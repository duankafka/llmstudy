package com.llmdojo.backend.migration;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.llmdojo.backend.entity.*;
import com.llmdojo.backend.mapper.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/**
 * 一次性内容迁移:解析仓库根目录的 878 个 .md + 静态资产,写入 PostgreSQL。
 * 运行: mvn spring-boot:run -Dspring-boot.run.profiles=migrate
 * 幂等:每次运行先 TRUNCATE 内容表(不动 users/admin_users)。
 */
@Slf4j
@Component
@Profile("migrate")
@RequiredArgsConstructor
public class MigrationRunner implements CommandLineRunner {

    private static final String BASE = "https://llmdojo.dev";

    private final JdbcTemplate jdbcTemplate;
    private final ConfigurableApplicationContext context;
    private final ObjectMapper objectMapper;
    private final CourseModuleMapper moduleMapper;
    private final LessonMapper lessonMapper;
    private final LessonTopicMapper lessonTopicMapper;
    private final InterviewTopicMapper interviewTopicMapper;
    private final InterviewQuestionMapper interviewQuestionMapper;
    private final InterviewCompanyMapper interviewCompanyMapper;
    private final CompanyQuestionMapper companyQuestionMapper;
    private final GlossaryEntryMapper glossaryEntryMapper;
    private final PageContentMapper pageContentMapper;
    private final AssetMapper assetMapper;

    @Value("${llmdojo.migration.content-dir:../}")
    private String contentDir;
    @Value("${llmdojo.storage-dir:storage}")
    private String storageDir;

    private Path root;

    // 导入期内存映射
    private Map<String, Long> moduleIds = new HashMap<>();
    private Map<String, Long> lessonIds = new HashMap<>();          // "module/lesson" -> id
    private Map<String, Long> topicIdsByTitle = new HashMap<>();    // 面试话题标题 -> id
    private Map<String, List<String>> questionOrder = new HashMap<>(); // topicSlug -> 有序 q slugs
    private Map<String, Long> questionIdsByTitle = new HashMap<>(); // 题目原文 -> id

    @Override
    public void run(String... args) throws Exception {
        root = Paths.get(contentDir).toAbsolutePath().normalize();
        log.info("内容目录: {}", root);

        for (String table : List.of("company_questions", "interview_questions", "interview_companies",
                "interview_topics", "lesson_topics", "lessons", "modules",
                "glossary_entries", "pages", "assets")) {
            jdbcTemplate.execute("TRUNCATE TABLE " + table + " RESTART IDENTITY CASCADE");
        }

        importModules();
        importLessons();
        importLessonTopics();
        importGlossary();
        importInterviewTopics();
        importInterviewQuestions();
        importCompanies();
        Map<String, Long> assetIds = importAssets();
        linkCompanyLogos(assetIds);
        importPages();
        verify();

        log.info("=== 迁移完成 ===");
        System.exit(SpringApplication.exit(context, () -> 0));
    }

    // ---------- 1. 模块(来自 curriculum.md) ----------

    private void importModules() throws IOException {
        String md = Files.readString(root.resolve("curriculum.md"));
        Pattern head = Pattern.compile("^## Module (\\d+): \\[([^]]+)]\\((" + BASE + "/learn/([^)]+))\\)");
        String[] lines = md.split("\n");
        for (int i = 0; i < lines.length; i++) {
            Matcher m = head.matcher(lines[i].trim());
            if (!m.matches()) {
                continue;
            }
            int no = Integer.parseInt(m.group(1));
            String title = m.group(2);
            String url = m.group(3);
            String slug = m.group(4);
            String description = lines[i + 1].trim();
            Matcher cnt = Pattern.compile("^(\\d+) lessons · (\\d+) topics · about (\\d+) h$")
                    .matcher(lines[i + 2].trim());
            int lessons = cnt.matches() ? Integer.parseInt(cnt.group(1)) : 0;
            int topics = cnt.matches() ? Integer.parseInt(cnt.group(2)) : 0;
            int hours = cnt.matches() ? Integer.parseInt(cnt.group(3)) : 0;

            CourseModule mod = new CourseModule();
            mod.setSlug(slug);
            mod.setTitle(title);
            mod.setDescription(description);
            mod.setSortOrder(no);
            mod.setStatus("published");
            ObjectNode meta = objectMapper.createObjectNode();
            meta.put("lesson_count", lessons);
            meta.put("topic_count", topics);
            meta.put("duration_hours", hours);
            mod.setMetaJson(meta);
            moduleMapper.insert(mod);
            moduleIds.put(slug, mod.getId());
            log.info("模块 {}. {} ({})", no, title, slug);
        }
    }

    // ---------- 2. 课程(learn/{module}/{lesson}.md) ----------

    private void importLessons() throws IOException {
        Pattern breadcrumb = Pattern.compile(
                "^Module \\d+: .*? · Lesson (\\d+) · (\\d+) topics? · (\\d+) min · (\\w+)");
        for (Map.Entry<String, Long> e : moduleIds.entrySet()) {
            String moduleSlug = e.getKey();
            try (Stream<Path> files = Files.list(root.resolve("learn").resolve(moduleSlug))) {
                List<Path> mds = files.filter(p -> p.getFileName().toString().endsWith(".md")).sorted().toList();
                for (Path p : mds) {
                    String lessonSlug = p.getFileName().toString().replaceAll("\\.md$", "");
                    MarkdownParser.Parsed parsed = MarkdownParser.parse(Files.readString(p));

                    Lesson lesson = new Lesson();
                    lesson.setModuleId(e.getValue());
                    lesson.setSlug(lessonSlug);
                    lesson.setTitle(parsed.title());
                    lesson.setBlurb(parsed.blurb());
                    lesson.setAbilities(parseAbilities(parsed));
                    lesson.setSourcesMd(parsed.sections().get("Sources"));

                    Matcher m = breadcrumb.matcher(parsed.introBody());
                    if (m.find()) {
                        lesson.setSortOrder(Integer.parseInt(m.group(1)));
                        lesson.setDurationMin(Integer.parseInt(m.group(3)));
                        lesson.setLevel(m.group(4).toLowerCase());
                    } else {
                        lesson.setSortOrder(99);
                        log.warn("课程 {} 无面包屑元数据行", lessonSlug);
                    }
                    lesson.setStatus("published");
                    lesson.setVisibility("public");
                    lessonMapper.insert(lesson);
                    lessonIds.put(moduleSlug + "/" + lessonSlug, lesson.getId());
                    log.info("课程 {}/{}", moduleSlug, lessonSlug);
                }
            }
        }
    }

    private List<String> parseAbilities(MarkdownParser.Parsed parsed) {
        String sec = parsed.sections().get("You will be able to");
        List<String> abilities = new ArrayList<>();
        if (sec != null) {
            for (String line : sec.split("\n")) {
                String t = line.trim();
                if (t.startsWith("- ")) {
                    abilities.add(t.substring(2).trim());
                }
            }
        }
        return abilities;
    }

    // ---------- 3. 课程话题(话题页 index.html 的进度条导航:title="N. 标题" + href 真 slug) ----------
    // 原站 slug 是手工精简的(如 "where-meaning-comes-from" 少了 the),不能从标题 slugify,
    // 但每个话题页都有全课导航,title 属性带序号和真实标题,href 末尾是真实 slug。

    private void importLessonTopics() throws IOException {
        Pattern navItem = Pattern.compile(
                "title=\"(\\d+)\\. ([^\"]+)\"[^>]*href=\"/learn/[^/]+/[^/]+/([^\"]+)\"");
        int total = 0;
        for (Map.Entry<String, Long> e : lessonIds.entrySet()) {
            String path = e.getKey();
            Long lessonId = e.getValue();
            Path lessonDir = root.resolve("learn").resolve(path.replace('/', java.io.File.separatorChar));

            List<String> dirSlugs;
            try (Stream<Path> entries = Files.list(lessonDir)) {
                dirSlugs = entries.filter(Files::isDirectory)
                        .map(p -> p.getFileName().toString())
                        .sorted().toList();
            }

            Path navHtml = null;
            for (String dirSlug : dirSlugs) {
                Path h = lessonDir.resolve(dirSlug).resolve("index.html");
                if (Files.exists(h)) {
                    navHtml = h;
                    break;
                }
            }
            if (navHtml == null) {
                log.warn("课程 {} 没有任何话题页 index.html", path);
                continue;
            }

            Set<String> used = new HashSet<>();
            Matcher m = navItem.matcher(Files.readString(navHtml));
            while (m.find()) {
                String slug = m.group(3);
                if (!used.add(slug)) {
                    continue;
                }
                if (!dirSlugs.contains(slug)) {
                    log.warn("导航 slug 无目录: {}/{}", path, slug);
                }
                LessonTopic topic = new LessonTopic();
                topic.setLessonId(lessonId);
                topic.setSlug(slug);
                topic.setTitle(unescapeHtml(m.group(2)));
                topic.setSortOrder(Integer.parseInt(m.group(1)));
                topic.setStatus("published");
                topic.setVisibility("member"); // 原站课程正文需登录
                lessonTopicMapper.insert(topic);
                total++;
            }
            for (String dirSlug : dirSlugs) {
                if (!used.contains(dirSlug)) {
                    log.warn("目录无导航条目: {}/{}", path, dirSlug);
                }
            }
        }
        log.info("课程话题 {} 条", total);
    }

    private String unescapeHtml(String s) {
        return s.replace("&amp;", "&").replace("&#39;", "'").replace("&quot;", "\"")
                .replace("&lt;", "<").replace("&gt;", ">");
    }

    // ---------- 4. 词条(glossary/{slug}.md) ----------

    private void importGlossary() throws IOException {
        try (Stream<Path> files = Files.list(root.resolve("glossary"))) {
            for (Path p : files.filter(f -> f.getFileName().toString().endsWith(".md")).sorted().toList()) {
                MarkdownParser.Parsed parsed = MarkdownParser.parse(Files.readString(p));
                GlossaryEntry entry = new GlossaryEntry();
                entry.setSlug(p.getFileName().toString().replaceAll("\\.md$", ""));
                entry.setTerm(parsed.title());
                entry.setBlurb(parsed.blurb());
                entry.setBodyMd(parsed.introBody());
                entry.setTags(new ArrayList<>());
                entry.setRelated(parseRelated(parsed.sections().get("Related")));
                entry.setStatus("published");
                entry.setVisibility("public");
                glossaryEntryMapper.insert(entry);
            }
        }
        log.info("词条 {} 条", glossaryEntryMapper.selectCount(null));
    }

    // ---------- 5. 面试话题(interview/topic/{slug}.md,排序取 interview.md 章节顺序) ----------

    private void importInterviewTopics() throws IOException {
        // interview.md 的章节顺序 = 页面展示顺序
        List<String> displayOrder = new ArrayList<>();
        for (String line : Files.readString(root.resolve("interview.md")).split("\n")) {
            if (line.startsWith("## ")) {
                displayOrder.add(line.substring(3).trim());
            }
        }

        Pattern taughtIn = Pattern.compile(BASE + "/learn/([^/]+)/([^)]+)");
        try (Stream<Path> files = Files.list(root.resolve("interview").resolve("topic"))) {
            List<Path> mds = files.filter(f -> f.getFileName().toString().endsWith(".md")).sorted().toList();
            for (Path p : mds) {
                String slug = p.getFileName().toString().replaceAll("\\.md$", "");
                MarkdownParser.Parsed parsed = MarkdownParser.parse(Files.readString(p));
                String title = parsed.title().replaceAll(" interview questions$", "");

                InterviewTopic topic = new InterviewTopic();
                topic.setSlug(slug);
                topic.setTitle(title);
                topic.setDescription(parsed.blurb());

                Matcher m = taughtIn.matcher(parsed.introBody());
                if (m.find()) {
                    String lessonPath = m.group(1) + "/" + m.group(2);
                    topic.setLessonId(lessonIds.get(lessonPath));
                }
                topic.setSortOrder(Math.max(0, displayOrder.indexOf(title)));
                topic.setStatus("published");
                topic.setVisibility("public");
                interviewTopicMapper.insert(topic);
                topicIdsByTitle.put(title, topic.getId());

                // 话题 md 里题目的展示顺序(从原文的 "## [题目](链接)" 行解析)
                List<String> order = new ArrayList<>();
                for (String line : Files.readString(p).split("\n")) {
                    Matcher qm = Pattern.compile(BASE + "/interview/q/([^)]+)").matcher(line);
                    if (line.startsWith("## ") && qm.find()) {
                        order.add(qm.group(1));
                    }
                }
                questionOrder.put(slug, order);
                log.info("话题 {} ({})", title, slug);
            }
        }
        log.info("面试话题 {} 条(interview.md 章节 {})", topicIdsByTitle.size(), displayOrder.size());
    }

    // ---------- 6. 面试题(interview/q/{slug}.md) ----------

    private void importInterviewQuestions() throws IOException {
        // 元数据行两种格式:
        //   短:"X interview question · Topic: 话题"
        //   长:"X interview question · Asked at/by … · YouTube|collected on GitHub|interview write-up · Topic: 话题"
        Pattern metaShort = Pattern.compile(
                "^(Junior|Mid-level|Senior) interview question · Topic: (.+)$");
        Pattern metaLong = Pattern.compile(
                "^(Junior|Mid-level|Senior) interview question · (.+?) · Topic: (.+)$");

        try (Stream<Path> files = Files.list(root.resolve("interview").resolve("q"))) {
            List<Path> mds = files.filter(f -> f.getFileName().toString().endsWith(".md")).sorted().toList();
            for (Path p : mds) {
                String slug = p.getFileName().toString().replaceAll("\\.md$", "");
                MarkdownParser.Parsed parsed = MarkdownParser.parse(Files.readString(p));

                InterviewQuestion q = new InterviewQuestion();
                q.setSlug(slug);
                q.setTitle(parsed.title());
                q.setBlurb(parsed.blurb());
                q.setBodyMd(parsed.sections().get("Model answer"));
                q.setRelated(parseRelated(parsed.sections().get("Related")));

                String intro = parsed.introBody();
                String level;
                String topicTitle;
                List<String> askedBy = new ArrayList<>();
                String collected = null;
                Matcher m = metaShort.matcher(intro);
                if (m.find()) {
                    level = m.group(1);
                    topicTitle = m.group(2);
                } else {
                    m = metaLong.matcher(intro);
                    if (m.find()) {
                        level = m.group(1);
                        topicTitle = m.group(3);
                        for (String seg : m.group(2).split(" · ")) {
                            if (seg.startsWith("Asked at ")) {
                                askedBy.addAll(List.of(seg.substring("Asked at ".length()).split(", ")));
                            } else if (seg.equals("Asked by candidates")) {
                                askedBy.add("candidates");
                            } else if (seg.equals("YouTube")) {
                                collected = "youtube";
                            } else if (seg.startsWith("collected on ")) {
                                collected = seg.substring("collected on ".length()).toLowerCase();
                            } else if (seg.equals("interview write-up")) {
                                collected = "write-up";
                            } else {
                                log.warn("题目 {} 未知元数据段: {}", slug, seg);
                            }
                        }
                    } else {
                        level = null;
                        topicTitle = null;
                        log.warn("题目 {} 元数据行未匹配: {}", slug, intro.lines().findFirst().orElse(""));
                    }
                }
                if (level != null) {
                    q.setLevel(switch (level) {
                        case "Junior" -> "junior";
                        case "Mid-level" -> "mid-level";
                        default -> "senior";
                    });
                    q.setSource(askedBy.isEmpty() ? null : String.join(", ", askedBy));
                    q.setTopicId(topicIdsByTitle.get(topicTitle));
                    if (q.getTopicId() == null) {
                        log.warn("题目 {} 的话题未找到: {}", slug, topicTitle);
                    }
                }

                ObjectNode meta = objectMapper.createObjectNode();
                meta.put("updated_at", parsed.updatedAt());
                if (collected != null) {
                    meta.put("collected", collected);
                }
                if (!askedBy.isEmpty()) {
                    ArrayNode asked = meta.putArray("asked_at");
                    askedBy.forEach(asked::add);
                }
                q.setMetaJson(meta);
                q.setStatus("published");
                q.setVisibility("public");
                interviewQuestionMapper.insert(q);
                questionIdsByTitle.put(q.getTitle(), q.getId());
            }
        }
        // 按话题 md 的顺序回填 sort_order
        for (Map.Entry<String, List<String>> e : questionOrder.entrySet()) {
            int order = 0;
            for (String qSlug : e.getValue()) {
                InterviewQuestion q = interviewQuestionMapper.selectOne(Wrappers.<InterviewQuestion>lambdaQuery()
                        .eq(InterviewQuestion::getSlug, qSlug));
                if (q != null) {
                    q.setSortOrder(++order);
                    interviewQuestionMapper.updateById(q);
                }
            }
        }
        log.info("面试题 {} 条", interviewQuestionMapper.selectCount(null));
    }

    // ---------- 7. 公司(interview/companies/{slug}.md,h3 题目标题精确匹配题库) ----------

    private void importCompanies() throws IOException {
        Pattern metaLine = Pattern.compile("^(.+?) · (\\d+) questions reported");
        try (Stream<Path> files = Files.list(root.resolve("interview").resolve("companies"))) {
            List<Path> mds = files.filter(f -> f.getFileName().toString().endsWith(".md")).sorted().toList();
            for (Path p : mds) {
                String slug = p.getFileName().toString().replaceAll("\\.md$", "");
                MarkdownParser.Parsed parsed = MarkdownParser.parse(Files.readString(p));

                InterviewCompany company = new InterviewCompany();
                company.setSlug(slug);
                company.setName(parsed.title().replaceAll(" interview questions$", ""));
                company.setDescription(parsed.blurb());
                company.setStatus("published");
                company.setVisibility("public");

                ObjectNode meta = objectMapper.createObjectNode();
                Matcher m = metaLine.matcher(parsed.introBody());
                if (m.find()) {
                    meta.put("category", m.group(1));
                    meta.put("question_count", Integer.parseInt(m.group(2)));
                }
                company.setMetaJson(meta);
                interviewCompanyMapper.insert(company);

                int order = 0;
                int matched = 0;
                for (String line : Files.readString(p).split("\n")) {
                    String t = line.trim();
                    if (!t.startsWith("### ")) {
                        continue;
                    }
                    String title = t.substring(4).trim();
                    Long qid = questionIdsByTitle.get(title);
                    if (qid == null) {
                        log.warn("公司 {} 的题目未在题库中找到: {}", slug, title.substring(0, Math.min(60, title.length())));
                        continue;
                    }
                    CompanyQuestion cq = new CompanyQuestion();
                    cq.setCompanyId(company.getId());
                    cq.setQuestionId(qid);
                    cq.setSortOrder(++order);
                    companyQuestionMapper.insert(cq);
                    matched++;
                }
                log.info("公司 {} (匹配 {}/{} 题)", slug, matched, order);
            }
        }
    }

    // ---------- 8. 资产(logos/fonts/icon → storage 去重落盘 + 登记) ----------

    private Map<String, Long> importAssets() throws IOException {
        Map<String, Long> byUrlPath = new HashMap<>();
        List<Path[]> items = new ArrayList<>(); // {src, urlPath, kind}
        try (Stream<Path> s = Files.list(root.resolve("logos"))) {
            s.filter(f -> f.getFileName().toString().endsWith(".svg")).sorted().forEach(p ->
                    items.add(new Path[]{p, Path.of("/logos/" + p.getFileName()), Path.of("logo")}));
        }
        try (Stream<Path> s = Files.list(root.resolve("_next").resolve("static").resolve("media"))) {
            s.filter(f -> f.getFileName().toString().endsWith(".woff2")).sorted().forEach(p ->
                    items.add(new Path[]{p, Path.of("/_next/static/media/" + p.getFileName()), Path.of("font")}));
        }
        Path icon = root.resolve("icon.svg");
        if (Files.exists(icon)) {
            items.add(new Path[]{icon, Path.of("/icon.svg"), Path.of("icon")});
        }

        Path storage = Paths.get(storageDir).toAbsolutePath().normalize();
        for (Path[] item : items) {
            Path src = item[0];
            String urlPath = item[1].toString();
            String kind = item[2].toString();
            byte[] bytes = Files.readAllBytes(src);
            String sha = sha256(bytes);
            String name = src.getFileName().toString();
            int dot = name.lastIndexOf('.');
            String ext = dot >= 0 ? name.substring(dot + 1) : "";
            String relPath = sha.substring(0, 2) + "/" + sha + (ext.isEmpty() ? "" : "." + ext);
            Path target = storage.resolve(relPath);
            if (!Files.exists(target)) {
                Files.createDirectories(target.getParent());
                Files.write(target, bytes);
            }
            Asset asset = new Asset();
            asset.setFilename(src.getFileName().toString());
            asset.setStoragePath(relPath);
            asset.setUrlPath(urlPath);
            asset.setMime(kind.equals("font") ? "font/woff2" : "image/svg+xml");
            asset.setSize((long) bytes.length);
            asset.setSha256(sha);
            asset.setKind(kind);
            assetMapper.insert(asset);
            byUrlPath.put(urlPath, asset.getId());
        }
        log.info("资产 {} 件 → {}", byUrlPath.size(), storage);
        return byUrlPath;
    }

    private void linkCompanyLogos(Map<String, Long> assetIds) {
        int linked = 0;
        for (InterviewCompany company : interviewCompanyMapper.selectList(null)) {
            Long assetId = assetIds.get("/logos/" + company.getSlug() + ".svg");
            if (assetId != null) {
                company.setLogoAssetId(assetId);
                interviewCompanyMapper.updateById(company);
                linked++;
            }
        }
        log.info("公司 logo 关联 {}/{}", linked, interviewCompanyMapper.selectCount(null));
    }

    // ---------- 9. 静态页 ----------

    private void importPages() throws IOException {
        insertPageFromMd("index", "index.md", "LLM Dojo: AI engineering course and interview prep", true, null);
        insertPageFromMd("curriculum", "curriculum.md", "Curriculum", false,
                meta("module_count", 7));
        insertPageFromMd("glossary", "glossary.md", "Glossary", false,
                meta("entry_count", glossaryEntryMapper.selectCount(null).intValue()));
        insertPageFromMd("interview", "interview.md", "Interview prep", false,
                meta("topic_count", topicIdsByTitle.size()).put("question_count",
                        interviewQuestionMapper.selectCount(null).intValue()));
        Path companiesIndex = root.resolve("interview").resolve("companies.md");
        if (Files.exists(companiesIndex)) {
            insertPageFromMd("interview-companies", "interview/companies.md", "Companies", false,
                    meta("company_count", interviewCompanyMapper.selectCount(null).intValue()));
        }
        insertPageFromMd("playground", "playground.md", "Neural network playground", false, null);

        // 无 .md 的占位页(内容由后台补录)
        for (String[] p : new String[][]{
                {"sign-in", "Sign in"}, {"account", "Account"}, {"progress", "Progress"},
                {"gpt2", "GPT-2 Playground"}, {"404", "Not found"}}) {
            PageContent page = new PageContent();
            page.setSlug(p[0]);
            page.setTitle(p[1]);
            page.setStatus("published");
            page.setVisibility("public");
            pageContentMapper.insert(page);
        }
        log.info("静态页 {} 条", pageContentMapper.selectCount(null));
    }

    private void insertPageFromMd(String slug, String relPath, String title, boolean fullBody, ObjectNode meta)
            throws IOException {
        Path p = root.resolve(relPath);
        if (!Files.exists(p)) {
            log.warn("页面 md 不存在: {}", relPath);
            return;
        }
        MarkdownParser.Parsed parsed = MarkdownParser.parse(Files.readString(p));
        PageContent page = new PageContent();
        page.setSlug(slug);
        page.setTitle(title);
        page.setBodyMd(fullBody ? Files.readString(p) : parsed.introBody());
        page.setMetaJson(meta);
        page.setStatus("published");
        page.setVisibility("public");
        pageContentMapper.insert(page);
    }

    private ObjectNode meta(String key, int value) {
        ObjectNode node = objectMapper.createObjectNode();
        node.put(key, value);
        return node;
    }

    // ---------- Related 链接 → [{"kind","slug"}] ----------

    private JsonNode parseRelated(String section) {
        ArrayNode refs = objectMapper.createArrayNode();
        if (section == null) {
            return refs;
        }
        for (String[] item : MarkdownParser.linkItems(section)) {
            String url = item[1];
            ObjectNode ref = objectMapper.createObjectNode();
            String rest = url.startsWith(BASE) ? url.substring(BASE.length()) : url;
            if (rest.startsWith("/interview/q/")) {
                ref.put("kind", "interview_question");
                ref.put("slug", rest.substring("/interview/q/".length()));
            } else if (rest.startsWith("/interview/topic/")) {
                ref.put("kind", "interview_topic");
                ref.put("slug", rest.substring("/interview/topic/".length()));
            } else if (rest.startsWith("/glossary/")) {
                ref.put("kind", "glossary");
                ref.put("slug", rest.substring("/glossary/".length()));
            } else if (rest.startsWith("/learn/")) {
                ref.put("kind", "lesson");
                ref.put("slug", rest.substring("/learn/".length()));
            } else {
                continue; // 首页/课程目录等跳过
            }
            refs.add(ref);
        }
        return refs;
    }

    // ---------- 校验 ----------

    private void verify() {
        Map<String, Long> expect = Map.of(
                "modules", 7L,
                "lessons", 41L,
                "lesson_topics", 296L,
                "interview_topics", 47L,
                "interview_questions", 492L,
                "interview_companies", 58L,
                "glossary_entries", 83L);
        log.info("=== 校验 ===");
        boolean ok = true;
        for (Map.Entry<String, Long> e : expect.entrySet()) {
            Long actual = jdbcTemplate.queryForObject("SELECT count(*) FROM " + e.getKey(), Long.class);
            boolean match = actual.equals(e.getValue());
            ok &= match;
            log.info("{}: 期望 {} 实际 {} {}", e.getKey(), e.getValue(), actual, match ? "✓" : "✗");
        }
        log.info("company_questions: {}", jdbcTemplate.queryForObject("SELECT count(*) FROM company_questions", Long.class));
        log.info("assets: {}", jdbcTemplate.queryForObject("SELECT count(*) FROM assets", Long.class));
        log.info("校验{}", ok ? "通过" : "未通过(查看上方 ✗ 项)");
    }

    private String sha256(byte[] bytes) {
        try {
            return java.util.HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
