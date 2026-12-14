package com.llmdojo.backend.controller.member;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.CourseModule;
import com.llmdojo.backend.entity.GlossaryEntry;
import com.llmdojo.backend.entity.InterviewQuestion;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.entity.LessonTopic;
import com.llmdojo.backend.mapper.CourseModuleMapper;
import com.llmdojo.backend.mapper.GlossaryEntryMapper;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.mapper.LessonMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
import com.llmdojo.backend.service.member.MemberAccess;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** 前台术语表 API:仅返回已发布内容,member 内容需登录 */
@RestController
@RequestMapping("/api/glossary")
@RequiredArgsConstructor
public class GlossaryController {

    /** bodyMd 中 "Also called xxx." 行(别名) */
    private static final Pattern ALIAS = Pattern.compile("^Also called\\s+(.+?)\\.\\s*$", Pattern.MULTILINE);

    /** DB blurb 存的是 "Term: ...",前台渲染去掉前缀 */
    private static String displayBlurb(GlossaryEntry e) {
        String blurb = e.getBlurb();
        if (blurb != null && blurb.startsWith(e.getTerm() + ":")) {
            return blurb.substring(e.getTerm().length() + 1).stripLeading();
        }
        return blurb;
    }

    public record EntrySummary(Long id, String slug, String term, String blurb, List<String> tags,
                               Integer sortOrder, JsonNode taughtAt) {
    }

    public record QuestionSummary(Long id, String slug, String title, String level, String blurb,
                                  Integer sortOrder) {
    }

    public record RelatedTerm(String slug, String term) {
    }

    public record EntryDetail(Long id, String slug, String term, String blurb, List<String> tags,
                              Integer sortOrder, JsonNode taughtAt, String alias,
                              String moduleTitle, String lessonTitle, String topicTitle,
                              List<QuestionSummary> questions, List<RelatedTerm> relatedTerms) {
    }

    private final GlossaryEntryMapper glossaryMapper;
    private final CourseModuleMapper moduleMapper;
    private final LessonMapper lessonMapper;
    private final LessonTopicMapper topicMapper;
    private final InterviewQuestionMapper questionMapper;

    @GetMapping
    public ApiResponse<List<EntrySummary>> list() {
        return ApiResponse.ok(glossaryMapper.selectList(Wrappers.<GlossaryEntry>lambdaQuery()
                        .eq(GlossaryEntry::getStatus, "published")
                        .orderByAsc(GlossaryEntry::getSortOrder).orderByAsc(GlossaryEntry::getId))
                .stream().map(e -> new EntrySummary(e.getId(), e.getSlug(), e.getTerm(), displayBlurb(e),
                        e.getTags(), e.getSortOrder(), e.getTaughtAt())).toList());
    }

    @GetMapping("/{slug}")
    public ApiResponse<EntryDetail> entry(@PathVariable String slug, HttpServletRequest request) {
        GlossaryEntry e = glossaryMapper.selectOne(Wrappers.<GlossaryEntry>lambdaQuery()
                .eq(GlossaryEntry::getSlug, slug).eq(GlossaryEntry::getStatus, "published"));
        if (e == null) {
            throw BizException.notFound("术语不存在");
        }
        MemberAccess.requireIfMember(e.getVisibility(), request);

        String alias = null;
        if (e.getBodyMd() != null) {
            Matcher m = ALIAS.matcher(e.getBodyMd());
            if (m.find()) {
                alias = m.group(1);
            }
        }

        String moduleTitle = null;
        String lessonTitle = null;
        String topicTitle = null;
        JsonNode ta = e.getTaughtAt();
        if (ta != null) {
            moduleTitle = moduleTitleBySlug(ta.path("module").asText(null));
            lessonTitle = lessonTitleBySlug(ta.path("lesson").asText(null));
            topicTitle = topicTitleBySlug(ta.path("topic").asText(null));
        }

        List<QuestionSummary> questions = new ArrayList<>();
        if (e.getQuestionSlugs() != null && !e.getQuestionSlugs().isEmpty()) {
            Map<String, InterviewQuestion> bySlug = questionMapper.selectList(
                            Wrappers.<InterviewQuestion>lambdaQuery()
                                    .in(InterviewQuestion::getSlug, e.getQuestionSlugs())
                                    .eq(InterviewQuestion::getStatus, "published"))
                    .stream().collect(Collectors.toMap(InterviewQuestion::getSlug, Function.identity()));
            for (String qs : e.getQuestionSlugs()) {
                InterviewQuestion q = bySlug.get(qs);
                if (q != null) {
                    questions.add(new QuestionSummary(q.getId(), q.getSlug(), q.getTitle(),
                            q.getLevel(), q.getBlurb(), q.getSortOrder()));
                }
            }
        }

        List<RelatedTerm> relatedTerms = new ArrayList<>();
        if (e.getRelated() != null && e.getRelated().isArray()) {
            List<String> slugs = new ArrayList<>();
            for (JsonNode n : e.getRelated()) {
                if ("glossary".equals(n.path("kind").asText())) {
                    String rs = n.path("slug").asText(null);
                    if (rs != null) {
                        slugs.add(rs);
                    }
                }
            }
            if (!slugs.isEmpty()) {
                Map<String, GlossaryEntry> bySlug = glossaryMapper.selectList(
                                Wrappers.<GlossaryEntry>lambdaQuery()
                                        .in(GlossaryEntry::getSlug, slugs)
                                        .eq(GlossaryEntry::getStatus, "published"))
                        .stream().collect(Collectors.toMap(GlossaryEntry::getSlug, Function.identity()));
                for (String rs : slugs) {
                    GlossaryEntry re = bySlug.get(rs);
                    if (re != null) {
                        relatedTerms.add(new RelatedTerm(re.getSlug(), re.getTerm()));
                    }
                }
            }
        }

        return ApiResponse.ok(new EntryDetail(e.getId(), e.getSlug(), e.getTerm(), displayBlurb(e),
                e.getTags(), e.getSortOrder(), e.getTaughtAt(), alias, moduleTitle, lessonTitle,
                topicTitle, questions, relatedTerms));
    }

    private String moduleTitleBySlug(String slug) {
        if (slug == null) return null;
        CourseModule m = moduleMapper.selectOne(Wrappers.<CourseModule>lambdaQuery()
                .eq(CourseModule::getSlug, slug).eq(CourseModule::getStatus, "published"));
        return m == null ? null : m.getTitle();
    }

    private String lessonTitleBySlug(String slug) {
        if (slug == null) return null;
        Lesson l = lessonMapper.selectOne(Wrappers.<Lesson>lambdaQuery()
                .eq(Lesson::getSlug, slug).eq(Lesson::getStatus, "published"));
        return l == null ? null : l.getTitle();
    }

    private String topicTitleBySlug(String slug) {
        if (slug == null) return null;
        LessonTopic t = topicMapper.selectOne(Wrappers.<LessonTopic>lambdaQuery()
                .eq(LessonTopic::getSlug, slug).eq(LessonTopic::getStatus, "published"));
        return t == null ? null : t.getTitle();
    }
}
