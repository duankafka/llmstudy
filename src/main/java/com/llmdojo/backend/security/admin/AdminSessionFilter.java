package com.llmdojo.backend.security.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.entity.AdminSession;
import com.llmdojo.backend.entity.AdminUser;
import com.llmdojo.backend.mapper.AdminSessionMapper;
import com.llmdojo.backend.mapper.AdminUserMapper;
import com.llmdojo.backend.service.admin.RbacService;
import com.llmdojo.backend.util.SecureToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

/** 后台管理员会话过滤器:从 admin_session cookie 恢复登录态;权限 = 用户各角色并集(owner 全权限),每请求查库即时生效 */
@Component
@RequiredArgsConstructor
public class AdminSessionFilter extends OncePerRequestFilter {

    public static final String COOKIE_NAME = "admin_session";
    public static final String ATTR_ADMIN = "adminUser";
    public static final String ATTR_SESSION = "adminSession";

    private final AdminSessionMapper adminSessionMapper;
    private final AdminUserMapper adminUserMapper;
    private final RbacService rbacService;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = readCookie(request);
        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            AdminSession session = adminSessionMapper.selectOne(Wrappers.<AdminSession>lambdaQuery()
                    .eq(AdminSession::getTokenHash, SecureToken.sha256(token)));
            if (session != null && session.getExpiresAt().isAfter(OffsetDateTime.now())) {
                AdminUser admin = adminUserMapper.selectById(session.getAdminUserId());
                if (admin != null && "active".equals(admin.getStatus())) {
                    List<SimpleGrantedAuthority> authorities = new ArrayList<>();
                    rbacService.roleCodesOfUser(admin.getId())
                            .forEach(code -> authorities.add(new SimpleGrantedAuthority("ROLE_" + code.toUpperCase())));
                    rbacService.permCodesOfUser(admin.getId())
                            .forEach(code -> authorities.add(new SimpleGrantedAuthority(code)));
                    UsernamePasswordAuthenticationToken auth =
                            new UsernamePasswordAuthenticationToken(admin, null, authorities);
                    SecurityContextHolder.getContext().setAuthentication(auth);
                    request.setAttribute(ATTR_ADMIN, admin);
                    request.setAttribute(ATTR_SESSION, session);
                }
            }
        }
        chain.doFilter(request, response);
    }

    private String readCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
