package com.llmdojo.backend.security.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.AdminPendingAuth;
import com.llmdojo.backend.entity.AdminSession;
import com.llmdojo.backend.entity.AdminUser;
import com.llmdojo.backend.entity.RecoveryCode;
import com.llmdojo.backend.mapper.AdminPendingAuthMapper;
import com.llmdojo.backend.mapper.AdminSessionMapper;
import com.llmdojo.backend.mapper.AdminUserMapper;
import com.llmdojo.backend.mapper.RecoveryCodeMapper;
import com.llmdojo.backend.security.TotpService;
import com.llmdojo.backend.service.admin.AuditService;
import com.llmdojo.backend.service.admin.RbacService;
import com.llmdojo.backend.util.CryptoUtil;
import com.llmdojo.backend.util.SecureToken;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;

/** 后台管理员认证:密码登录 → TOTP/恢复码 → 会话(cookie 只存 token,库只存哈希) */
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    public record AdminView(Long id, String email, String displayName, List<String> roles,
                            List<String> perms, boolean totpEnabled) {
    }

    public record LoginResult(boolean requiresTotp, String tempToken, AdminView admin) {
    }

    public record TotpSetup(String tempToken, String secret, String otpauthUri) {
    }

    private final AdminUserMapper adminUserMapper;
    private final AdminSessionMapper adminSessionMapper;
    private final RecoveryCodeMapper recoveryCodeMapper;
    private final AdminPendingAuthMapper pendingMapper;
    private final PasswordEncoder passwordEncoder;
    private final TotpService totpService;
    private final CryptoUtil cryptoUtil;
    private final AuditService auditService;
    private final RbacService rbacService;

    @Value("${llmdojo.security.admin-session-ttl-hours:24}")
    private int ttlHours;
    @Value("${llmdojo.security.cookie-secure:false}")
    private boolean cookieSecure;

    // ---------- 登录 ----------

    public LoginResult login(String email, String password, String ip, String userAgent,
                             HttpServletResponse response) {
        AdminUser user = findByEmail(email);
        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw BizException.unauthorized("邮箱或密码错误");
        }
        if ("suspended".equals(user.getStatus())) {
            throw BizException.forbidden("账号已停用");
        }
        user.setLastLoginAt(OffsetDateTime.now());
        adminUserMapper.updateById(user);

        if (user.getTotpSecret() != null) {
            String tempToken = createPending(user.getId(), "login", null, 5);
            return new LoginResult(true, tempToken, null);
        }
        createSession(user, ip, userAgent, response);
        return new LoginResult(false, null, view(user));
    }

    /** 登录第二步:TOTP 验证码(验证通过才消费临时令牌,输错可重试) */
    public LoginResult totpLogin(String tempToken, String code, String ip, String userAgent,
                                 HttpServletResponse response) {
        AdminPendingAuth pending = findPending(tempToken, "login");
        AdminUser user = pendingUserById(pending.getAdminUserId());
        if (!totpService.verify(cryptoUtil.decrypt(user.getTotpSecret()), code)) {
            throw BizException.unauthorized("验证码错误或已过期");
        }
        pendingMapper.deleteById(pending.getId());
        createSession(user, ip, userAgent, response);
        return new LoginResult(false, null, view(user));
    }

    /** 登录第二步:恢复码(一次性,验证通过才消费临时令牌) */
    public LoginResult recoveryLogin(String tempToken, String recoveryCode, String ip, String userAgent,
                                     HttpServletResponse response) {
        AdminPendingAuth pending = findPending(tempToken, "login");
        AdminUser user = pendingUserById(pending.getAdminUserId());
        RecoveryCode rc = recoveryCodeMapper.selectOne(Wrappers.<RecoveryCode>lambdaQuery()
                .eq(RecoveryCode::getAdminUserId, user.getId())
                .eq(RecoveryCode::getCodeHash, SecureToken.sha256(normalizeCode(recoveryCode)))
                .isNull(RecoveryCode::getUsedAt));
        if (rc == null) {
            throw BizException.unauthorized("恢复码无效或已使用");
        }
        rc.setUsedAt(OffsetDateTime.now());
        recoveryCodeMapper.updateById(rc);
        pendingMapper.deleteById(pending.getId());
        createSession(user, ip, userAgent, response);
        return new LoginResult(false, null, view(user));
    }

    /** 首次启动:admin_users 为空时创建第一个 owner 账号并登录 */
    public LoginResult bootstrap(String email, String password, String displayName, String ip,
                                 String userAgent, HttpServletResponse response) {
        if (adminUserMapper.selectCount(null) > 0) {
            throw BizException.forbidden("系统已初始化,不允许再次引导");
        }
        AdminUser user = new AdminUser();
        user.setEmail(email.trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setDisplayName(displayName.trim());
        user.setStatus("active");
        adminUserMapper.insert(user);
        rbacService.replaceRolesByCodes(user.getId(), List.of("owner"));
        createSession(user, ip, userAgent, response);
        return new LoginResult(false, null, view(user));
    }

    // ---------- 会话 ----------

    public void logout(HttpServletRequest request, HttpServletResponse response) {
        AdminSession session = (AdminSession) request.getAttribute(AdminSessionFilter.ATTR_SESSION);
        if (session != null) {
            adminSessionMapper.deleteById(session.getId());
        }
        clearCookie(response);
    }

    public AdminView me(HttpServletRequest request) {
        AdminUser user = (AdminUser) request.getAttribute(AdminSessionFilter.ATTR_ADMIN);
        return view(user);
    }

    /** 敏感操作前重新强验证:开了 TOTP 验码,否则验密码;刷新 10 分钟窗口 */
    public void reverify(String code, String password, HttpServletRequest request) {
        AdminUser user = currentAdmin(request);
        AdminSession session = (AdminSession) request.getAttribute(AdminSessionFilter.ATTR_SESSION);
        if (user.getTotpSecret() != null) {
            if (code == null || !totpService.verify(cryptoUtil.decrypt(user.getTotpSecret()), code)) {
                throw BizException.unauthorized("验证码错误或已过期");
            }
        } else if (password == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw BizException.unauthorized("密码错误");
        }
        session.setRecentAuthAt(OffsetDateTime.now());
        adminSessionMapper.updateById(session);
        auditService.recordDirect(user.getId(), request.getRemoteAddr(),
                "reauthenticate", "admin_user", user.getId(), null);
    }

    // ---------- TOTP 绑定 ----------

    /** 生成待绑定的密钥,返回 otpauth URI 供前端渲染二维码 */
    public TotpSetup totpSetup(HttpServletRequest request) {
        AdminUser user = currentAdmin(request);
        if (user.getTotpSecret() != null) {
            throw BizException.badRequest("已开启两步验证");
        }
        String secret = totpService.generateSecret();
        String tempToken = createPending(user.getId(), "totp_setup", cryptoUtil.encrypt(secret), 10);
        return new TotpSetup(tempToken, secret, totpService.qrDataUri(user.getEmail(), secret));
    }

    /** 验证绑定码,启用 TOTP,返回恢复码(仅此一次展示) */
    public List<String> totpVerifySetup(String tempToken, String code, HttpServletRequest request) {
        AdminUser user = currentAdmin(request);
        AdminPendingAuth pending = consumePending(tempToken, "totp_setup");
        if (!pending.getAdminUserId().equals(user.getId())) {
            throw BizException.forbidden("验证会话不匹配");
        }
        String secret = cryptoUtil.decrypt(pending.getSecretCipher());
        if (!totpService.verify(secret, code)) {
            throw BizException.unauthorized("验证码错误或已过期");
        }
        user.setTotpSecret(pending.getSecretCipher());
        adminUserMapper.updateById(user);

        recoveryCodeMapper.delete(Wrappers.<RecoveryCode>lambdaQuery()
                .eq(RecoveryCode::getAdminUserId, user.getId()));
        List<String> codes = List.of(totpService.generateRecoveryCodes());
        for (String c : codes) {
            RecoveryCode rc = new RecoveryCode();
            rc.setAdminUserId(user.getId());
            rc.setCodeHash(SecureToken.sha256(normalizeCode(c)));
            recoveryCodeMapper.insert(rc);
        }
        refreshRecentAuth(request);
        return codes;
    }

    /** 关闭 TOTP(需近期强验证窗口内) */
    public void totpDisable(String code, HttpServletRequest request) {
        AdminUser user = currentAdmin(request);
        if (user.getTotpSecret() == null) {
            throw BizException.badRequest("未开启两步验证");
        }
        if (!totpService.verify(cryptoUtil.decrypt(user.getTotpSecret()), code)) {
            throw BizException.unauthorized("验证码错误或已过期");
        }
        // updateById 忽略 null 字段,清空 totp_secret 必须显式 set
        adminUserMapper.update(null, Wrappers.<AdminUser>lambdaUpdate()
                .eq(AdminUser::getId, user.getId())
                .set(AdminUser::getTotpSecret, null));
        recoveryCodeMapper.delete(Wrappers.<RecoveryCode>lambdaQuery()
                .eq(RecoveryCode::getAdminUserId, user.getId()));
    }

    // ---------- 内部 ----------

    private AdminUser findByEmail(String email) {
        return adminUserMapper.selectOne(Wrappers.<AdminUser>lambdaQuery()
                .eq(AdminUser::getEmail, email.trim().toLowerCase()));
    }

    private AdminUser currentAdmin(HttpServletRequest request) {
        return (AdminUser) request.getAttribute(AdminSessionFilter.ATTR_ADMIN);
    }

    private AdminUser pendingUserById(Long adminUserId) {
        AdminUser user = adminUserMapper.selectById(adminUserId);
        if (user == null || "suspended".equals(user.getStatus())) {
            throw BizException.forbidden("账号已停用");
        }
        return user;
    }

    /** 仅查找校验,不消费(登录码输错可重试);绑定流程用 consumePending */
    private AdminPendingAuth findPending(String tempToken, String kind) {
        if (tempToken == null || tempToken.isBlank()) {
            throw BizException.unauthorized("验证会话缺失,请重新登录");
        }
        AdminPendingAuth pending = pendingMapper.selectOne(Wrappers.<AdminPendingAuth>lambdaQuery()
                .eq(AdminPendingAuth::getTokenHash, SecureToken.sha256(tempToken)));
        if (pending == null || !kind.equals(pending.getKind())
                || pending.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw BizException.unauthorized("验证会话已过期,请重新登录");
        }
        return pending;
    }

    private String createPending(Long adminUserId, String kind, String secretCipher, int minutes) {
        String token = SecureToken.generate();
        AdminPendingAuth pending = new AdminPendingAuth();
        pending.setAdminUserId(adminUserId);
        pending.setTokenHash(SecureToken.sha256(token));
        pending.setKind(kind);
        pending.setSecretCipher(secretCipher);
        pending.setExpiresAt(OffsetDateTime.now().plusMinutes(minutes));
        pendingMapper.insert(pending);
        return token;
    }

    private AdminPendingAuth consumePending(String tempToken, String kind) {
        if (tempToken == null || tempToken.isBlank()) {
            throw BizException.unauthorized("验证会话缺失,请重新登录");
        }
        AdminPendingAuth pending = pendingMapper.selectOne(Wrappers.<AdminPendingAuth>lambdaQuery()
                .eq(AdminPendingAuth::getTokenHash, SecureToken.sha256(tempToken)));
        if (pending == null || !kind.equals(pending.getKind())
                || pending.getExpiresAt().isBefore(OffsetDateTime.now())) {
            throw BizException.unauthorized("验证会话已过期,请重新登录");
        }
        pendingMapper.deleteById(pending.getId());
        return pending;
    }

    private void createSession(AdminUser user, String ip, String userAgent, HttpServletResponse response) {
        String token = SecureToken.generate();
        AdminSession session = new AdminSession();
        session.setAdminUserId(user.getId());
        session.setTokenHash(SecureToken.sha256(token));
        session.setExpiresAt(OffsetDateTime.now().plusHours(ttlHours));
        session.setRecentAuthAt(OffsetDateTime.now());
        session.setIp(ip);
        session.setUserAgent(userAgent == null ? null
                : userAgent.substring(0, Math.min(500, userAgent.length())));
        adminSessionMapper.insert(session);
        auditService.recordDirect(user.getId(), ip, "login", "admin_user", user.getId(), null);

        ResponseCookie cookie = ResponseCookie.from(AdminSessionFilter.COOKIE_NAME, token)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/")
                .maxAge(Duration.ofHours(ttlHours))
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearCookie(HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(AdminSessionFilter.COOKIE_NAME, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Lax")
                .path("/")
                .maxAge(0)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void refreshRecentAuth(HttpServletRequest request) {
        AdminSession session = (AdminSession) request.getAttribute(AdminSessionFilter.ATTR_SESSION);
        if (session != null) {
            session.setRecentAuthAt(OffsetDateTime.now());
            adminSessionMapper.updateById(session);
        }
    }

    private AdminView view(AdminUser user) {
        return new AdminView(user.getId(), user.getEmail(), user.getDisplayName(),
                rbacService.roleCodesOfUser(user.getId()),
                rbacService.permCodesOfUser(user.getId()),
                user.getTotpSecret() != null);
    }

    /** 恢复码规范化:去分隔符、大写,入库与校验两侧一致 */
    private String normalizeCode(String code) {
        return code.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
    }
}
