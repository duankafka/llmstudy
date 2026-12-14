-- ============================================================
-- V1: llmdojo 初始 schema —— 内容库 + 双用户体系(21 张表)
--
-- 约定:
--   * MyBatis-Plus 映射:表名 snake_case,实体 @TableName
--   * JSONB 字段在实体中用 JacksonTypeHandler 映射(String/JsonNode)
--   * 状态/枚举用 VARCHAR + CHECK(便于 Java enum 映射,避免 PG 原生 enum 变更困难)
--   * 所有内容表统一带: status / visibility / sort_order / editor_id / updated_at / created_at
--   * token/totp 一律只存哈希或密文,不存明文
-- ============================================================

-- ---------- 一、后台管理员 ----------

CREATE TABLE admin_users (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    display_name  VARCHAR(100) NOT NULL,
    role          VARCHAR(16)  NOT NULL DEFAULT 'editor'
                  CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
    totp_secret   VARCHAR(512),            -- AES-GCM 加密存储;NULL = 未开启两步验证
    status        VARCHAR(16)  NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'suspended')),
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON COLUMN admin_users.totp_secret IS 'AES-GCM 密文(base64),空表示未开启 TOTP';

CREATE TABLE admin_sessions (
    id             BIGSERIAL PRIMARY KEY,
    admin_user_id  BIGINT NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
    token_hash     CHAR(64) NOT NULL UNIQUE,   -- SHA-256(cookie token),不存明文
    expires_at     TIMESTAMPTZ NOT NULL,       -- 固定 1 天,不顺延
    recent_auth_at TIMESTAMPTZ NOT NULL,       -- 最近一次强验证(密码/TOTP)时间
    ip             VARCHAR(64),
    user_agent     VARCHAR(512),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_sessions_user_expires ON admin_sessions (admin_user_id, expires_at);

CREATE TABLE recovery_codes (
    id             BIGSERIAL PRIMARY KEY,
    admin_user_id  BIGINT NOT NULL REFERENCES admin_users (id) ON DELETE CASCADE,
    code_hash      CHAR(64) NOT NULL UNIQUE,   -- TOTP 恢复码的哈希
    used_at        TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_recovery_codes_user ON recovery_codes (admin_user_id);

-- ---------- 二、前台用户 ----------

CREATE TABLE users (
    id                BIGSERIAL PRIMARY KEY,
    email             VARCHAR(255) UNIQUE,     -- 可空:微信/GitHub(私密邮箱)用户无邮箱
    email_verified_at TIMESTAMPTZ,
    password_hash     VARCHAR(100),            -- 可空:纯 OAuth 用户无密码
    display_name      VARCHAR(100) NOT NULL,
    avatar_url        VARCHAR(512),
    status            VARCHAR(16) NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active', 'suspended')),
    last_login_at     TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ              -- 软删除(GDPR)
);

CREATE TABLE user_identities (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    provider     VARCHAR(16) NOT NULL CHECK (provider IN ('wechat', 'google', 'github')),
    provider_sub VARCHAR(255) NOT NULL,        -- unionid / google sub / github id
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_sub)
);
CREATE INDEX idx_user_identities_user ON user_identities (user_id);

CREATE TABLE user_sessions (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  CHAR(64) NOT NULL UNIQUE,      -- SHA-256(cookie token)
    expires_at  TIMESTAMPTZ NOT NULL,          -- 15 天,活跃访问可顺延
    ip          VARCHAR(64),
    user_agent  VARCHAR(512),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_user_sessions_user_expires ON user_sessions (user_id, expires_at);

CREATE TABLE user_progress (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    entity_type VARCHAR(24) NOT NULL
                CHECK (entity_type IN ('lesson_topic', 'interview_question', 'glossary')),
    entity_id   BIGINT NOT NULL,
    status      VARCHAR(16) NOT NULL DEFAULT 'not_started'
                CHECK (status IN ('not_started', 'in_progress', 'completed')),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, entity_type, entity_id)
);

CREATE TABLE password_resets (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  CHAR(64) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_password_resets_user ON password_resets (user_id);

-- ---------- 三、课程内容:modules → lessons → lesson_topics ----------

CREATE TABLE modules (
    id           BIGSERIAL PRIMARY KEY,
    slug         VARCHAR(100) NOT NULL UNIQUE,
    title        VARCHAR(200) NOT NULL,
    description  TEXT,
    sort_order   INT NOT NULL DEFAULT 0,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    meta_json    JSONB,       -- {lesson_count, topic_count, duration_min} 发布时缓存
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE lessons (
    id           BIGSERIAL PRIMARY KEY,
    module_id    BIGINT NOT NULL REFERENCES modules (id) ON DELETE CASCADE,
    slug         VARCHAR(100) NOT NULL,
    title        VARCHAR(200) NOT NULL,
    blurb        TEXT,                          -- 一句话导语
    abilities    JSONB,                         -- ["You will be able to" 列表]
    sources_md   TEXT,                          -- Sources 段落 markdown
    level        VARCHAR(16) CHECK (level IN ('beginner', 'intermediate', 'advanced')),
    duration_min INT,
    sort_order   INT NOT NULL DEFAULT 0,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility   VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'member')),
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (module_id, slug)
);
CREATE INDEX idx_lessons_module_order ON lessons (module_id, sort_order);
CREATE INDEX idx_lessons_status ON lessons (status, visibility);

CREATE TABLE lesson_topics (
    id           BIGSERIAL PRIMARY KEY,
    lesson_id    BIGINT NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
    slug         VARCHAR(100) NOT NULL,
    title        VARCHAR(200) NOT NULL,
    body_md      TEXT,                          -- 正文;原站抓取缺失,后台补录
    sort_order   INT NOT NULL DEFAULT 0,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility   VARCHAR(16) NOT NULL DEFAULT 'member' CHECK (visibility IN ('public', 'member')),
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (lesson_id, slug)
);
CREATE INDEX idx_lesson_topics_lesson_order ON lesson_topics (lesson_id, sort_order);

-- ---------- 四、资产(先建,interview_companies 要引用) ----------

CREATE TABLE assets (
    id           BIGSERIAL PRIMARY KEY,
    filename     VARCHAR(255) NOT NULL,         -- 原始文件名
    storage_path VARCHAR(512) NOT NULL UNIQUE,  -- 磁盘路径 storage/{sha256前2}/{sha256}.{ext}
    url_path     VARCHAR(512) NOT NULL UNIQUE,  -- 对外路径,如 /logos/adobe.svg
    mime         VARCHAR(100),
    size         BIGINT NOT NULL,
    sha256       CHAR(64) NOT NULL,
    kind         VARCHAR(16) NOT NULL DEFAULT 'image'
                 CHECK (kind IN ('font', 'image', 'logo', 'icon', 'other')),
    width        INT,                           -- 图片尺寸
    height       INT,
    alt          VARCHAR(255),
    uploaded_by  BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assets_sha256 ON assets (sha256);

-- ---------- 五、面试:topics → questions,companies M:N questions ----------

CREATE TABLE interview_topics (
    id           BIGSERIAL PRIMARY KEY,
    slug         VARCHAR(100) NOT NULL UNIQUE,
    title        VARCHAR(200) NOT NULL,
    description  TEXT,
    lesson_id    BIGINT UNIQUE REFERENCES lessons (id) ON DELETE SET NULL,  -- 40 条映射,7 条 NULL;1:1
    sort_order   INT NOT NULL DEFAULT 0,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility   VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'member')),
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON COLUMN interview_topics.lesson_id IS '面试话题对应课程(40/47 有映射,1:1,NULL 表示独立话题)';

CREATE TABLE interview_questions (
    id           BIGSERIAL PRIMARY KEY,
    slug         VARCHAR(255) NOT NULL UNIQUE,
    title        TEXT NOT NULL,                 -- 题目原文(很长,用 TEXT)
    blurb        TEXT,                          -- 一句话提要
    body_md      TEXT,                          -- Model answer
    topic_id     BIGINT NOT NULL REFERENCES interview_topics (id) ON DELETE CASCADE,
    level        VARCHAR(16) CHECK (level IN ('junior', 'mid-level', 'senior')),
    source       VARCHAR(255),                  -- 公司名列表(可能多公司,逗号分隔)
    meta_json    JSONB,                         -- {collected_on, updated_at}
    related      JSONB,                         -- [{"kind":"interview_question","slug":"..."}]
    sort_order   INT NOT NULL DEFAULT 0,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility   VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'member')),
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_interview_questions_topic ON interview_questions (topic_id, sort_order);
CREATE INDEX idx_interview_questions_status ON interview_questions (status, visibility);

CREATE TABLE interview_companies (
    id             BIGSERIAL PRIMARY KEY,
    slug           VARCHAR(100) NOT NULL UNIQUE,
    name           VARCHAR(100) NOT NULL,
    description    TEXT,
    logo_asset_id  BIGINT REFERENCES assets (id) ON DELETE SET NULL,
    meta_json      JSONB,                       -- {question_count, levels}
    sort_order     INT NOT NULL DEFAULT 0,
    status         VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility     VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'member')),
    canonical_url  VARCHAR(512),
    editor_id      BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE company_questions (
    id          BIGSERIAL PRIMARY KEY,
    company_id  BIGINT NOT NULL REFERENCES interview_companies (id) ON DELETE CASCADE,
    question_id BIGINT NOT NULL REFERENCES interview_questions (id) ON DELETE CASCADE,
    sort_order  INT NOT NULL DEFAULT 0,
    UNIQUE (company_id, question_id)
);
CREATE INDEX idx_company_questions_question ON company_questions (question_id);

-- ---------- 六、词条 / 静态页 / 重定向 ----------

CREATE TABLE glossary_entries (
    id           BIGSERIAL PRIMARY KEY,
    slug         VARCHAR(100) NOT NULL UNIQUE,
    term         VARCHAR(200) NOT NULL,
    blurb        TEXT,
    body_md      TEXT,
    tags         JSONB,                         -- ["inference", "latency"]
    related      JSONB,                         -- [{"kind":"glossary","slug":"..."}]
    sort_order   INT NOT NULL DEFAULT 0,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility   VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'member')),
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_glossary_status ON glossary_entries (status, visibility);

CREATE TABLE pages (
    id           BIGSERIAL PRIMARY KEY,
    slug         VARCHAR(100) NOT NULL UNIQUE,  -- index / curriculum / playground / gpt2 / sign-in / account / progress / 404
    title        VARCHAR(200) NOT NULL,
    body_md      TEXT,
    meta_json    JSONB,
    status       VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    visibility   VARCHAR(16) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'member')),
    canonical_url VARCHAR(512),
    editor_id    BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE redirects (
    id          BIGSERIAL PRIMARY KEY,
    path        VARCHAR(255) NOT NULL UNIQUE,   -- 源路径,如 /progress
    target      VARCHAR(255) NOT NULL,
    status_code INT NOT NULL DEFAULT 307
);

-- ---------- 七、版本 / 审计 ----------

CREATE TABLE revisions (
    id          BIGSERIAL PRIMARY KEY,
    entity_type VARCHAR(32) NOT NULL,           -- lesson_topic / interview_question / glossary ...
    entity_id   BIGINT NOT NULL,
    body_md     TEXT,
    meta_json   JSONB,
    editor_id   BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_revisions_entity ON revisions (entity_type, entity_id);

CREATE TABLE audit_log (
    id          BIGSERIAL PRIMARY KEY,
    admin_user_id BIGINT REFERENCES admin_users (id) ON DELETE SET NULL,
    action      VARCHAR(16) NOT NULL
                CHECK (action IN ('create', 'update', 'publish', 'unpublish', 'delete', 'login', 'reauthenticate')),
    entity_type VARCHAR(32),
    entity_id   BIGINT,
    diff        JSONB,                          -- 变更前后差异
    ip          VARCHAR(64),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_log_user_time ON audit_log (admin_user_id, created_at);

-- ---------- 八、updated_at 自动维护 ----------

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_modules_updated        BEFORE UPDATE ON modules             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_lessons_updated        BEFORE UPDATE ON lessons             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_lesson_topics_updated  BEFORE UPDATE ON lesson_topics       FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_interview_topics_updated  BEFORE UPDATE ON interview_topics    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_interview_questions_updated BEFORE UPDATE ON interview_questions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_interview_companies_updated BEFORE UPDATE ON interview_companies FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_glossary_updated       BEFORE UPDATE ON glossary_entries    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_pages_updated          BEFORE UPDATE ON pages               FOR EACH ROW EXECUTE FUNCTION set_updated_at();
