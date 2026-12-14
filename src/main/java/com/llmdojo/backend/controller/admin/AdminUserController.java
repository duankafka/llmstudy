package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.AdminSession;
import com.llmdojo.backend.entity.AdminUser;
import com.llmdojo.backend.entity.AdminUserRole;
import com.llmdojo.backend.mapper.AdminSessionMapper;
import com.llmdojo.backend.mapper.AdminUserMapper;
import com.llmdojo.backend.mapper.AdminUserRoleMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AdminSupport;
import com.llmdojo.backend.service.admin.AuditService;
import com.llmdojo.backend.service.admin.RbacService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;

/** 管理员账号管理:查看 admin-user:view,全部写操作 admin-user:write,敏感操作需近期强验证 */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    public record UserView(Long id, String email, String displayName, List<String> roles, String status,
                           boolean totpEnabled, OffsetDateTime lastLoginAt, OffsetDateTime createdAt) {
    }

    public record CreateRequest(@NotBlank @Email String email,
                                @NotBlank @Size(min = 8, max = 72) String password,
                                @NotBlank String displayName,
                                @NotEmpty List<String> roles) {
    }

    public record RolesRequest(@NotEmpty List<String> roles) {
    }

    public record StatusRequest(@NotBlank @jakarta.validation.constraints.Pattern(regexp = "active|suspended") String status) {
    }

    public record PasswordRequest(@NotBlank @Size(min = 8, max = 72) String password) {
    }

    private final AdminUserMapper adminUserMapper;
    private final AdminSessionMapper sessionMapper;
    private final AdminUserRoleMapper userRoleMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final RbacService rbacService;

    @GetMapping
    @PreAuthorize("hasAuthority('admin-user:view')")
    public ApiResponse<IPage<UserView>> list(@RequestParam(defaultValue = "1") long page,
                                             @RequestParam(defaultValue = "20") long size,
                                             @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(adminUserMapper.selectPage(new Page<>(page, size),
                        Wrappers.<AdminUser>lambdaQuery()
                                .and(StringUtils.hasText(keyword), w -> w
                                        .like(AdminUser::getEmail, keyword)
                                        .or().like(AdminUser::getDisplayName, keyword))
                                .orderByAsc(AdminUser::getId))
                .convert(this::view));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('admin-user:write')")
    @RequireRecentAuth
    public ApiResponse<UserView> create(@Valid @RequestBody CreateRequest req, HttpServletRequest request) {
        if (adminUserMapper.selectCount(Wrappers.<AdminUser>lambdaQuery()
                .eq(AdminUser::getEmail, req.email().trim().toLowerCase())) > 0) {
            throw BizException.badRequest("邮箱已存在");
        }
        List<String> roles = normalizeRoles(req.roles());
        AdminUser u = new AdminUser();
        u.setEmail(req.email().trim().toLowerCase());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setDisplayName(req.displayName().trim());
        u.setStatus("active");
        adminUserMapper.insert(u);
        rbacService.replaceRolesByCodes(u.getId(), roles);
        auditService.record(request, "create", "admin_user", u.getId(),
                AuditService.diff(null, String.join(",", roles)));
        return ApiResponse.ok(view(u));
    }

    @PutMapping("/{id}/roles")
    @PreAuthorize("hasAuthority('admin-user:write')")
    @RequireRecentAuth
    public ApiResponse<UserView> setRoles(@PathVariable Long id, @Valid @RequestBody RolesRequest req,
                                          HttpServletRequest request) {
        AdminUser target = require(id);
        if (target.getId().equals(AdminSupport.adminId(request))) {
            throw BizException.badRequest("不能修改自己的角色");
        }
        List<String> roles = normalizeRoles(req.roles());
        List<String> before = rbacService.roleCodesOfUser(id);
        if (before.contains(RbacService.OWNER_ROLE) && !roles.contains(RbacService.OWNER_ROLE)
                && ownerUserCount() <= 1) {
            throw BizException.badRequest("系统必须保留至少一个所有者");
        }
        rbacService.replaceRolesByCodes(id, roles);
        auditService.record(request, "update_roles", "admin_user", id,
                AuditService.diff(String.join(",", before), String.join(",", roles)));
        return ApiResponse.ok(view(target));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('admin-user:write')")
    @RequireRecentAuth
    public ApiResponse<UserView> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                           HttpServletRequest request) {
        AdminUser target = require(id);
        if ("suspended".equals(req.status()) && target.getId().equals(AdminSupport.adminId(request))) {
            throw BizException.badRequest("不能停用自己的账号");
        }
        auditService.record(request, "suspended".equals(req.status()) ? "suspend" : "activate",
                "admin_user", id, AuditService.diff(target.getStatus(), req.status()));
        target.setStatus(req.status());
        adminUserMapper.updateById(target);
        if ("suspended".equals(req.status())) {
            sessionMapper.delete(Wrappers.<AdminSession>lambdaQuery()
                    .eq(AdminSession::getAdminUserId, id));
        }
        return ApiResponse.ok(view(target));
    }

    @PatchMapping("/{id}/password")
    @PreAuthorize("hasAuthority('admin-user:write')")
    @RequireRecentAuth
    public ApiResponse<Void> setPassword(@PathVariable Long id, @Valid @RequestBody PasswordRequest req,
                                         HttpServletRequest request) {
        require(id);
        adminUserMapper.update(null, Wrappers.<AdminUser>lambdaUpdate()
                .eq(AdminUser::getId, id)
                .set(AdminUser::getPasswordHash, passwordEncoder.encode(req.password())));
        sessionMapper.delete(Wrappers.<AdminSession>lambdaQuery()
                .eq(AdminSession::getAdminUserId, id));   // 改密后强制重新登录
        auditService.record(request, "update_password", "admin_user", id, null);
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('admin-user:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        AdminUser target = require(id);
        if (target.getId().equals(AdminSupport.adminId(request))) {
            throw BizException.badRequest("不能删除自己");
        }
        adminUserMapper.deleteById(id);   // 会话/恢复码/待验证凭据/角色关联级联删除,内容 editor_id 置空
        auditService.record(request, "delete", "admin_user", id, null);
        return ApiResponse.ok();
    }

    private List<String> normalizeRoles(List<String> roles) {
        List<String> codes = roles.stream().map(String::trim).filter(StringUtils::hasText).distinct().toList();
        if (codes.isEmpty()) {
            throw BizException.badRequest("至少选择一个角色");
        }
        List<Long> ids = rbacService.roleIdsByCodes(codes);
        if (ids.size() != codes.size()) {
            throw BizException.badRequest("存在无效的角色");
        }
        return codes;
    }

    private long ownerUserCount() {
        List<Long> ownerRoleIds = rbacService.roleIdsByCodes(List.of(RbacService.OWNER_ROLE));
        if (ownerRoleIds.isEmpty()) {
            return 0;
        }
        return userRoleMapper.selectCount(Wrappers.<AdminUserRole>lambdaQuery()
                .eq(AdminUserRole::getRoleId, ownerRoleIds.get(0)));
    }

    private AdminUser require(Long id) {
        AdminUser u = adminUserMapper.selectById(id);
        if (u == null) {
            throw BizException.notFound("管理员不存在");
        }
        return u;
    }

    private UserView view(AdminUser u) {
        return new UserView(u.getId(), u.getEmail(), u.getDisplayName(),
                rbacService.roleCodesOfUser(u.getId()), u.getStatus(),
                u.getTotpSecret() != null, u.getLastLoginAt(), u.getCreatedAt());
    }
}
