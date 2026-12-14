-- 用户管理:前台会员管理菜单组。后台管理员体系(菜单 27-33)保持原样
INSERT INTO admin_menus (id, parent_id, path, type, title, url, icon, perm_code, sort_order) VALUES
    (34, NULL, '/34', 'group', '用户管理', NULL, NULL, NULL, 5),
    (35, 34, '/34/35', 'menu', '前台用户', '/members', 'Users', 'member:view', 1),
    (36, 35, '/34/35/36', 'permission', '前台用户写权限', NULL, NULL, 'member:write', 1);

-- 系统组顺延到第 6 位
UPDATE admin_menus SET sort_order = 6 WHERE id = 22;

-- 授权:owner 全量(与 V4 一致),admin 查看+写;editor/viewer 不给(会员隐私数据)
INSERT INTO admin_role_menus (role_id, menu_id)
SELECT r.id, m.id FROM admin_roles r CROSS JOIN admin_menus m
WHERE r.code = 'owner' AND m.id IN (34, 35, 36);

INSERT INTO admin_role_menus (role_id, menu_id)
SELECT r.id, m.id FROM admin_roles r CROSS JOIN admin_menus m
WHERE r.code = 'admin' AND m.id IN (35, 36);

SELECT setval('admin_menus_id_seq', (SELECT MAX(id) FROM admin_menus));
