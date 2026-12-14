-- V2: 管理员登录/绑定 TOTP 的中间态
-- 用途:
--   1) kind=login:      密码校验通过但已开启 TOTP,发临时令牌,等第二步验证码/恢复码
--   2) kind=totp_setup: 生成待确认的 TOTP 密钥,验证通过才正式启用
-- 临时令牌只存哈希;secret_cipher 是 AES-GCM 密文。

CREATE TABLE admin_pending_auth (
    id            BIGSERIAL PRIMARY KEY,
    admin_user_id BIGINT NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
    token_hash    CHAR(64) NOT NULL UNIQUE,   -- SHA-256(临时令牌)
    kind          VARCHAR(16) NOT NULL DEFAULT 'login'
                  CHECK (kind IN ('login', 'totp_setup')),
    secret_cipher TEXT,                       -- kind=totp_setup:待确认 TOTP 密钥密文
    expires_at    TIMESTAMPTZ NOT NULL,       -- login 5 分钟 / totp_setup 10 分钟
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_pending_auth_user ON admin_pending_auth (admin_user_id);
