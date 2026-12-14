package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.AdminMenu;
import com.llmdojo.backend.mapper.AdminMenuMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AdminSupport;
import com.llmdojo.backend.service.admin.AuditService;
import com.llmdojo.backend.service.admin.RbacService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 菜单管理:GET 返回当前用户可见树(侧栏),/all 返回全量树(管理),写操作 menu:write */
@RestController
@RequestMapping("/api/admin/menus")
@RequiredArgsConstructor
public class AdminMenuController {

    public record MenuRequest(Long parentId,
                              @NotBlank @Pattern(regexp = "group|menu|permission") String type,
                              @NotBlank String title,
                              String url, String icon, String permCode, Integer sortOrder) {
    }

    private final AdminMenuMapper menuMapper;
    private final RbacService rbacService;
    private final AuditService auditService;

    @GetMapping
    public ApiResponse<List<RbacService.MenuNode>> myMenus(HttpServletRequest request) {
        return ApiResponse.ok(rbacService.menuTreeForUser(AdminSupport.adminId(request)));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAuthority('menu:view')")
    public ApiResponse<List<RbacService.MenuNode>> all() {
        List<AdminMenu> all = rbacService.allMenus();
        return ApiResponse.ok(rbacService.buildTree(all, all));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('menu:write')")
    public ApiResponse<AdminMenu> create(@Valid @RequestBody MenuRequest req, HttpServletRequest request) {
        validateFields(req);
        if (StringUtils.hasText(req.permCode())
                && menuMapper.selectCount(Wrappers.<AdminMenu>lambdaQuery()
                        .eq(AdminMenu::getPermCode, req.permCode().trim())) > 0) {
            throw BizException.badRequest("权限码已存在");
        }
        AdminMenu m = apply(new AdminMenu(), req);
        menuMapper.insert(m);
        m.setPath(parentPath(req.parentId()) + m.getId());
        menuMapper.updateById(m);
        auditService.record(request, "create", "admin_menu", m.getId(), null);
        return ApiResponse.ok(m);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('menu:write')")
    public ApiResponse<AdminMenu> update(@PathVariable Long id, @Valid @RequestBody MenuRequest req,
                                         HttpServletRequest request) {
        AdminMenu m = require(id);
        if (req.parentId() != null && req.parentId().equals(id)) {
            throw BizException.badRequest("父级不能是自身");
        }
        validateFields(req);
        if (StringUtils.hasText(req.permCode())
                && menuMapper.selectCount(Wrappers.<AdminMenu>lambdaQuery()
                        .eq(AdminMenu::getPermCode, req.permCode().trim())
                        .ne(AdminMenu::getId, id)) > 0) {
            throw BizException.badRequest("权限码已存在");
        }
        String oldPath = m.getPath();
        Long oldParent = m.getParentId();
        apply(m, req);
        m.setPath(parentPath(req.parentId()) + id);
        menuMapper.updateById(m);
        if (oldParent == null ? req.parentId() != null : !oldParent.equals(req.parentId())) {
            // 父级变更:重写所有后代的 path
            List<AdminMenu> descendants = menuMapper.selectList(Wrappers.<AdminMenu>lambdaQuery()
                    .likeRight(AdminMenu::getPath, oldPath + "/"));
            for (AdminMenu d : descendants) {
                d.setPath(m.getPath() + d.getPath().substring(oldPath.length()));
                menuMapper.updateById(d);
            }
        }
        auditService.record(request, "update", "admin_menu", id, null);
        return ApiResponse.ok(m);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('menu:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        if (menuMapper.selectCount(Wrappers.<AdminMenu>lambdaQuery()
                .eq(AdminMenu::getParentId, id)) > 0) {
            throw BizException.badRequest("存在子节点,不能删除");
        }
        menuMapper.deleteById(id);
        auditService.record(request, "delete", "admin_menu", id, null);
        return ApiResponse.ok();
    }

    private void validateFields(MenuRequest req) {
        if ("menu".equals(req.type()) && !StringUtils.hasText(req.url())) {
            throw BizException.badRequest("菜单需要填写路由");
        }
        if (!"menu".equals(req.type()) && StringUtils.hasText(req.url())) {
            throw BizException.badRequest("仅菜单类型可填写路由");
        }
        if ("group".equals(req.type()) && (StringUtils.hasText(req.permCode()))) {
            throw BizException.badRequest("分组不能设置权限码");
        }
    }

    private String parentPath(Long parentId) {
        if (parentId == null) {
            return "/";
        }
        AdminMenu parent = require(parentId);
        return (parent.getPath() == null ? "/" : parent.getPath()) + parent.getId() + "/";
    }

    private AdminMenu apply(AdminMenu m, MenuRequest req) {
        m.setParentId(req.parentId());
        m.setType(req.type());
        m.setTitle(req.title().trim());
        m.setUrl("menu".equals(req.type()) ? req.url().trim() : null);
        m.setIcon("menu".equals(req.type()) ? req.icon() : null);
        m.setPermCode(StringUtils.hasText(req.permCode()) ? req.permCode().trim() : null);
        m.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        return m;
    }

    private AdminMenu require(Long id) {
        AdminMenu m = menuMapper.selectById(id);
        if (m == null) {
            throw BizException.notFound("菜单不存在");
        }
        return m;
    }
}
