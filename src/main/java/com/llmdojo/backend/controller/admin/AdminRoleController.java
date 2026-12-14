package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.AdminMenu;
import com.llmdojo.backend.entity.AdminRole;
import com.llmdojo.backend.entity.AdminRoleMenu;
import com.llmdojo.backend.entity.AdminUserRole;
import com.llmdojo.backend.mapper.AdminMenuMapper;
import com.llmdojo.backend.mapper.AdminRoleMapper;
import com.llmdojo.backend.mapper.AdminRoleMenuMapper;
import com.llmdojo.backend.mapper.AdminUserRoleMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AuditService;
import com.llmdojo.backend.service.admin.RbacService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 角色管理:查看 role:view,写操作 role:write;内置角色不可删,owner 角色的菜单关联由系统锁定 */
@RestController
@RequestMapping("/api/admin/roles")
@RequiredArgsConstructor
public class AdminRoleController {

    public record RoleView(Long id, String code, String name, boolean builtin, String remark, long userCount) {
    }

    public record RoleRequest(@NotBlank @Pattern(regexp = "[a-z][a-z0-9-]{0,31}") String code,
                              @NotBlank String name,
                              String remark) {
    }

    public record RoleUpdateRequest(@NotBlank String name, String remark) {
    }

    public record MenusRequest(@NotEmpty List<Long> menuIds) {
    }

    private final AdminRoleMapper roleMapper;
    private final AdminRoleMenuMapper roleMenuMapper;
    private final AdminUserRoleMapper userRoleMapper;
    private final AdminMenuMapper menuMapper;
    private final AuditService auditService;

    @GetMapping
    @PreAuthorize("hasAuthority('role:view')")
    public ApiResponse<List<RoleView>> list() {
        return ApiResponse.ok(roleMapper.selectList(Wrappers.<AdminRole>lambdaQuery()
                        .orderByAsc(AdminRole::getId))
                .stream().map(this::view).toList());
    }

    @GetMapping("/{id}/menus")
    @PreAuthorize("hasAuthority('role:view')")
    public ApiResponse<List<Long>> roleMenus(@PathVariable Long id) {
        require(id);
        return ApiResponse.ok(roleMenuMapper.selectObjs(Wrappers.<AdminRoleMenu>lambdaQuery()
                        .select(AdminRoleMenu::getMenuId).eq(AdminRoleMenu::getRoleId, id))
                .stream().map(o -> ((Number) o).longValue()).toList());
    }

    @PostMapping
    @PreAuthorize("hasAuthority('role:write')")
    public ApiResponse<RoleView> create(@Valid @RequestBody RoleRequest req, HttpServletRequest request) {
        if (roleMapper.selectCount(Wrappers.<AdminRole>lambdaQuery()
                .eq(AdminRole::getCode, req.code().trim())) > 0) {
            throw BizException.badRequest("角色编码已存在");
        }
        AdminRole r = new AdminRole();
        r.setCode(req.code().trim());
        r.setName(req.name().trim());
        r.setRemark(req.remark());
        r.setIsBuiltin(false);
        roleMapper.insert(r);
        auditService.record(request, "create", "admin_role", r.getId(), null);
        return ApiResponse.ok(view(r));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('role:write')")
    public ApiResponse<RoleView> update(@PathVariable Long id, @Valid @RequestBody RoleUpdateRequest req,
                                        HttpServletRequest request) {
        AdminRole r = require(id);
        auditService.record(request, "update", "admin_role", id,
                AuditService.diff(r.getName(), req.name().trim()));
        r.setName(req.name().trim());
        r.setRemark(req.remark());
        roleMapper.updateById(r);
        return ApiResponse.ok(view(r));
    }

    @PutMapping("/{id}/menus")
    @PreAuthorize("hasAuthority('role:write')")
    @RequireRecentAuth
    public ApiResponse<Void> setMenus(@PathVariable Long id, @Valid @RequestBody MenusRequest req,
                                      HttpServletRequest request) {
        AdminRole r = require(id);
        if (RbacService.OWNER_ROLE.equals(r.getCode())) {
            throw BizException.badRequest("所有者角色的权限由系统锁定,不可修改");
        }
        long menuCount = menuMapper.selectCount(Wrappers.<AdminMenu>lambdaQuery()
                .in(AdminMenu::getId, req.menuIds()));
        if (menuCount != req.menuIds().stream().distinct().count()) {
            throw BizException.badRequest("存在无效的菜单");
        }
        List<Long> before = roleMenuMapper.selectObjs(Wrappers.<AdminRoleMenu>lambdaQuery()
                        .select(AdminRoleMenu::getMenuId).eq(AdminRoleMenu::getRoleId, id))
                .stream().map(o -> ((Number) o).longValue()).sorted().toList();
        List<Long> after = req.menuIds().stream().distinct().sorted().toList();
        roleMenuMapper.delete(Wrappers.<AdminRoleMenu>lambdaQuery().eq(AdminRoleMenu::getRoleId, id));
        for (Long menuId : after) {
            AdminRoleMenu rm = new AdminRoleMenu();
            rm.setRoleId(id);
            rm.setMenuId(menuId);
            roleMenuMapper.insert(rm);
        }
        auditService.record(request, "update_menus", "admin_role", id,
                AuditService.diff(before.toString(), after.toString()));
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('role:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        AdminRole r = require(id);
        if (Boolean.TRUE.equals(r.getIsBuiltin())) {
            throw BizException.badRequest("内置角色不可删除");
        }
        roleMapper.deleteById(id);   // 用户/菜单关联级联删除
        auditService.record(request, "delete", "admin_role", id, null);
        return ApiResponse.ok();
    }

    private AdminRole require(Long id) {
        AdminRole r = roleMapper.selectById(id);
        if (r == null) {
            throw BizException.notFound("角色不存在");
        }
        return r;
    }

    private RoleView view(AdminRole r) {
        long userCount = userRoleMapper.selectCount(Wrappers.<AdminUserRole>lambdaQuery()
                .eq(AdminUserRole::getRoleId, r.getId()));
        return new RoleView(r.getId(), r.getCode(), r.getName(),
                Boolean.TRUE.equals(r.getIsBuiltin()), r.getRemark(), userCount);
    }
}
