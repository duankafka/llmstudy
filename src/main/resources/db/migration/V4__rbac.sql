-- RBAC:角色、用户-角色、菜单(无限层级)、角色-菜单
CREATE TABLE admin_roles (
    id         BIGSERIAL PRIMARY KEY,
    code       VARCHAR(32)  NOT NULL UNIQUE,
    name       VARCHAR(50)  NOT NULL,
    is_builtin BOOLEAN      NOT NULL DEFAULT FALSE,
    remark     VARCHAR(255),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE admin_user_roles (
    id            BIGSERIAL PRIMARY KEY,
    admin_user_id BIGINT NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
    role_id       BIGINT NOT NULL REFERENCES admin_roles (id) ON DELETE CASCADE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (admin_user_id, role_id)
);
CREATE INDEX idx_admin_user_roles_user ON admin_user_roles (admin_user_id);

CREATE TABLE admin_menus (
    id         BIGSERIAL PRIMARY KEY,
    parent_id  BIGINT REFERENCES admin_menus (id),
    path       VARCHAR(255),   -- 物化路径,如 /3/4/5
    type       VARCHAR(16) NOT NULL CHECK (type IN ('group', 'menu', 'permission')),
    title      VARCHAR(50) NOT NULL,
    url        VARCHAR(255),   -- menu:前端路由;group/permission 为空
    icon       VARCHAR(50),    -- lucide 图标名,仅 menu
    perm_code  VARCHAR(64) UNIQUE,  -- 权限码,menu=xxx:view,permission=xxx:write
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_menus_path ON admin_menus (path);

CREATE TABLE admin_role_menus (
    id         BIGSERIAL PRIMARY KEY,
    role_id    BIGINT NOT NULL REFERENCES admin_roles (id) ON DELETE CASCADE,
    menu_id    BIGINT NOT NULL REFERENCES admin_menus (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (role_id, menu_id)
);
CREATE INDEX idx_admin_role_menus_menu ON admin_role_menus (menu_id);

-- 内置角色
INSERT INTO admin_roles (code, name, is_builtin, remark) VALUES
    ('owner', '所有者', TRUE, '全部权限,代码强制锁定'),
    ('admin', '管理员', TRUE, '内容全权限 + 审计日志'),
    ('editor', '编辑', TRUE, '内容读写'),
    ('viewer', '访客', TRUE, '只读');

-- 菜单树:分组 > 菜单 > 权限点(写权限挂在菜单下,侧栏不显示 permission 行)
INSERT INTO admin_menus (id, parent_id, path, type, title, url, icon, perm_code, sort_order) VALUES
    (1, NULL, '/1', 'group', '总览', NULL, NULL, NULL, 1),
    (2, 1, '/1/2', 'menu', '仪表盘', '/', 'LayoutDashboard', 'dashboard:view', 1),

    (3, NULL, '/3', 'group', '课程', NULL, NULL, NULL, 2),
    (4, 3, '/3/4', 'menu', '模块', '/modules', 'BookOpen', 'module:view', 1),
    (5, 4, '/3/4/5', 'permission', '模块写权限', NULL, NULL, 'module:write', 1),
    (6, 3, '/3/6', 'menu', '课程', '/lessons', 'GraduationCap', 'lesson:view', 2),
    (7, 6, '/3/6/7', 'permission', '课程写权限', NULL, NULL, 'lesson:write', 1),
    (8, 3, '/3/8', 'menu', '主题', '/lesson-topics', 'FileText', 'lesson-topic:view', 3),
    (9, 8, '/3/8/9', 'permission', '主题写权限', NULL, NULL, 'lesson-topic:write', 1),

    (10, NULL, '/10', 'group', '面试', NULL, NULL, NULL, 3),
    (11, 10, '/10/11', 'menu', '面试话题', '/interview-topics', 'MessagesSquare', 'interview-topic:view', 1),
    (12, 11, '/10/11/12', 'permission', '面试话题写权限', NULL, NULL, 'interview-topic:write', 1),
    (13, 10, '/10/13', 'menu', '面试题', '/interview-questions', 'Briefcase', 'interview-question:view', 2),
    (14, 13, '/10/13/14', 'permission', '面试题写权限', NULL, NULL, 'interview-question:write', 1),
    (15, 10, '/10/15', 'menu', '公司', '/interview-companies', 'Building2', 'company:view', 3),
    (16, 15, '/10/15/16', 'permission', '公司写权限', NULL, NULL, 'company:write', 1),

    (17, NULL, '/17', 'group', '内容', NULL, NULL, NULL, 4),
    (18, 17, '/17/18', 'menu', '术语表', '/glossary', 'Library', 'glossary:view', 1),
    (19, 18, '/17/18/19', 'permission', '术语表写权限', NULL, NULL, 'glossary:write', 1),
    (20, 17, '/17/20', 'menu', '页面', '/pages', 'Globe', 'page:view', 2),
    (21, 20, '/17/20/21', 'permission', '页面写权限', NULL, NULL, 'page:write', 1),

    (22, NULL, '/22', 'group', '系统', NULL, NULL, NULL, 5),
    (23, 22, '/22/23', 'menu', '重定向', '/redirects', 'ArrowLeftRight', 'redirect:view', 1),
    (24, 23, '/22/23/24', 'permission', '重定向写权限', NULL, NULL, 'redirect:write', 1),
    (25, 22, '/22/25', 'menu', '资产', '/assets', 'Image', 'asset:view', 2),
    (26, 25, '/22/25/26', 'permission', '资产写权限', NULL, NULL, 'asset:write', 1),
    (27, 22, '/22/27', 'menu', '管理员', '/admin-users', 'UserCog', 'admin-user:view', 3),
    (28, 27, '/22/27/28', 'permission', '管理员写权限', NULL, NULL, 'admin-user:write', 1),
    (29, 22, '/22/29', 'menu', '审计日志', '/audit-logs', 'ScrollText', 'audit-log:view', 4),
    (30, 22, '/22/30', 'menu', '角色管理', '/roles', 'ShieldCheck', 'role:view', 5),
    (31, 30, '/22/30/31', 'permission', '角色写权限', NULL, NULL, 'role:write', 1),
    (32, 22, '/22/32', 'menu', '菜单管理', '/menus', 'ListTree', 'menu:view', 6),
    (33, 32, '/22/32/33', 'permission', '菜单写权限', NULL, NULL, 'menu:write', 1);

SELECT setval('admin_menus_id_seq', (SELECT MAX(id) FROM admin_menus));

-- 角色-菜单(与改造前能力一致):
-- owner:全部(代码另强制);admin:除管理员/角色/菜单管理;editor:内容读写;viewer:只读
INSERT INTO admin_role_menus (role_id, menu_id)
SELECT r.id, m.id FROM admin_roles r CROSS JOIN admin_menus m
WHERE r.code = 'owner';

INSERT INTO admin_role_menus (role_id, menu_id)
SELECT r.id, m.id FROM admin_roles r CROSS JOIN admin_menus m
WHERE r.code = 'admin' AND m.id NOT IN (27, 28, 30, 31, 32, 33);

INSERT INTO admin_role_menus (role_id, menu_id)
SELECT r.id, m.id FROM admin_roles r CROSS JOIN admin_menus m
WHERE r.code = 'editor' AND m.id BETWEEN 1 AND 26;

INSERT INTO admin_role_menus (role_id, menu_id)
SELECT r.id, m.id FROM admin_roles r CROSS JOIN admin_menus m
WHERE r.code = 'viewer' AND m.type <> 'permission' AND m.id NOT IN (27, 29, 30, 32);

-- 现有用户挂到同名角色,然后删除 admin_users.role 列
INSERT INTO admin_user_roles (admin_user_id, role_id)
SELECT u.id, r.id FROM admin_users u JOIN admin_roles r ON r.code = u.role;

ALTER TABLE admin_users DROP COLUMN role;
