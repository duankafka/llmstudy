package com.llmdojo.backend.service.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.entity.AdminMenu;
import com.llmdojo.backend.entity.AdminRole;
import com.llmdojo.backend.entity.AdminRoleMenu;
import com.llmdojo.backend.entity.AdminUserRole;
import com.llmdojo.backend.mapper.AdminMenuMapper;
import com.llmdojo.backend.mapper.AdminRoleMapper;
import com.llmdojo.backend.mapper.AdminRoleMenuMapper;
import com.llmdojo.backend.mapper.AdminUserRoleMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** RBAC 查询:用户角色、权限码并集、按角色过滤的菜单树;owner 角色代码强制全权限 */
@Service
@RequiredArgsConstructor
public class RbacService {

    public static final String OWNER_ROLE = "owner";

    public record MenuNode(Long id, Long parentId, String type, String title, String url, String icon,
                           String permCode, Integer sortOrder, List<MenuNode> children) {
    }

    private final AdminUserRoleMapper userRoleMapper;
    private final AdminRoleMapper roleMapper;
    private final AdminRoleMenuMapper roleMenuMapper;
    private final AdminMenuMapper menuMapper;

    public List<String> roleCodesOfUser(Long userId) {
        List<Long> roleIds = roleIdsOfUser(userId);
        if (roleIds.isEmpty()) {
            return List.of();
        }
        return roleMapper.selectBatchIds(roleIds).stream().map(AdminRole::getCode).toList();
    }

    public List<Long> roleIdsOfUser(Long userId) {
        return userRoleMapper.selectObjs(Wrappers.<AdminUserRole>lambdaQuery()
                        .select(AdminUserRole::getRoleId).eq(AdminUserRole::getAdminUserId, userId))
                .stream().map(o -> ((Number) o).longValue()).toList();
    }

    public List<Long> roleIdsByCodes(List<String> codes) {
        if (codes == null || codes.isEmpty()) {
            return List.of();
        }
        return roleMapper.selectObjs(Wrappers.<AdminRole>lambdaQuery()
                        .select(AdminRole::getId).in(AdminRole::getCode, codes))
                .stream().map(o -> ((Number) o).longValue()).toList();
    }

    /** 整体替换用户角色(role 码列表) */
    public void replaceRolesByCodes(Long userId, List<String> codes) {
        userRoleMapper.delete(Wrappers.<AdminUserRole>lambdaQuery()
                .eq(AdminUserRole::getAdminUserId, userId));
        for (Long roleId : roleIdsByCodes(codes)) {
            AdminUserRole ur = new AdminUserRole();
            ur.setAdminUserId(userId);
            ur.setRoleId(roleId);
            userRoleMapper.insert(ur);
        }
    }

    /** 用户全部权限码(多角色并集);owner 角色无视关联表,直接给全部 */
    public List<String> permCodesOfUser(Long userId) {
        List<String> roleCodes = roleCodesOfUser(userId);
        if (roleCodes.contains(OWNER_ROLE)) {
            return menuMapper.selectObjs(Wrappers.<AdminMenu>lambdaQuery()
                            .select(AdminMenu::getPermCode).isNotNull(AdminMenu::getPermCode))
                    .stream().map(String::valueOf).toList();
        }
        List<Long> roleIds = roleIdsOfUser(userId);
        if (roleIds.isEmpty()) {
            return List.of();
        }
        List<Long> menuIds = roleMenuMapper.selectObjs(Wrappers.<AdminRoleMenu>lambdaQuery()
                        .select(AdminRoleMenu::getMenuId).in(AdminRoleMenu::getRoleId, roleIds))
                .stream().map(o -> ((Number) o).longValue()).toList();
        if (menuIds.isEmpty()) {
            return List.of();
        }
        return menuMapper.selectObjs(Wrappers.<AdminMenu>lambdaQuery()
                        .select(AdminMenu::getPermCode).in(AdminMenu::getId, menuIds)
                        .isNotNull(AdminMenu::getPermCode))
                .stream().map(String::valueOf).toList();
    }

    /** 侧栏菜单树:按用户角色过滤,只含 group/menu;父分组自动补全;owner 全量 */
    public List<MenuNode> menuTreeForUser(Long userId) {
        List<String> roleCodes = roleCodesOfUser(userId);
        boolean owner = roleCodes.contains(OWNER_ROLE);
        List<AdminMenu> all = allMenus();
        if (owner) {
            return buildTree(all, all);
        }
        List<Long> roleIds = roleIdsOfUser(userId);
        if (roleIds.isEmpty()) {
            return List.of();
        }
        Set<Long> allowed = new HashSet<>(roleMenuMapper.selectObjs(Wrappers.<AdminRoleMenu>lambdaQuery()
                        .select(AdminRoleMenu::getMenuId).in(AdminRoleMenu::getRoleId, roleIds))
                .stream().map(o -> ((Number) o).longValue()).toList());
        List<AdminMenu> visible = new ArrayList<>(all.stream()
                .filter(m -> !"permission".equals(m.getType()) && allowed.contains(m.getId()))
                .toList());
        // 补全可见节点的祖先分组
        Map<Long, AdminMenu> byId = new HashMap<>();
        all.forEach(m -> byId.put(m.getId(), m));
        Set<Long> visibleIds = new HashSet<>(visible.stream().map(AdminMenu::getId).toList());
        for (AdminMenu m : List.copyOf(visible)) {
            AdminMenu p = m.getParentId() == null ? null : byId.get(m.getParentId());
            while (p != null && !visibleIds.contains(p.getId())) {
                visible.add(p);
                visibleIds.add(p.getId());
                p = p.getParentId() == null ? null : byId.get(p.getParentId());
            }
        }
        return buildTree(all, visible);
    }

    public List<AdminMenu> allMenus() {
        return menuMapper.selectList(Wrappers.<AdminMenu>lambdaQuery()
                .orderByAsc(AdminMenu::getSortOrder).orderByAsc(AdminMenu::getId));
    }

    public List<MenuNode> buildTree(List<AdminMenu> all, List<AdminMenu> nodes) {
        Set<Long> ids = new HashSet<>(nodes.stream().map(AdminMenu::getId).toList());
        Map<Long, List<AdminMenu>> children = new HashMap<>();
        for (AdminMenu m : nodes) {
            if (m.getParentId() != null && ids.contains(m.getParentId())) {
                children.computeIfAbsent(m.getParentId(), k -> new ArrayList<>()).add(m);
            }
        }
        Comparator<AdminMenu> cmp = Comparator.comparing(AdminMenu::getSortOrder)
                .thenComparing(AdminMenu::getId);
        children.values().forEach(l -> l.sort(cmp));
        List<MenuNode> roots = new ArrayList<>();
        for (AdminMenu m : nodes) {
            if (m.getParentId() == null || !ids.contains(m.getParentId())) {
                roots.add(toNode(m, children));
            }
        }
        roots.sort(Comparator.comparing(MenuNode::sortOrder).thenComparing(MenuNode::id));
        return roots;
    }

    private MenuNode toNode(AdminMenu m, Map<Long, List<AdminMenu>> children) {
        List<MenuNode> kids = children.getOrDefault(m.getId(), List.of()).stream()
                .map(c -> toNode(c, children)).toList();
        return new MenuNode(m.getId(), m.getParentId(), m.getType(), m.getTitle(), m.getUrl(),
                m.getIcon(), m.getPermCode(), m.getSortOrder(), kids);
    }
}
