-- 补全审计动作枚举:管理员账号/前台会员管理用到,此前插入审计会违反约束导致 500
ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;
ALTER TABLE audit_log ADD CONSTRAINT audit_log_action_check
    CHECK (action IN ('create', 'update', 'publish', 'unpublish', 'delete', 'login', 'reauthenticate',
                      'suspend', 'activate', 'update_roles', 'update_password', 'revoke_sessions'));
