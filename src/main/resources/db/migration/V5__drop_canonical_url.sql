-- 规范链接字段废弃:URL 可由 slug 结构推导,前端不再展示
ALTER TABLE modules DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE lessons DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE lesson_topics DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE interview_topics DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE interview_questions DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE interview_companies DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE glossary_entries DROP COLUMN IF EXISTS canonical_url;
ALTER TABLE pages DROP COLUMN IF EXISTS canonical_url;
