package com.llmdojo.backend.controller.member;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.Asset;
import com.llmdojo.backend.entity.CompanyQuestion;
import com.llmdojo.backend.entity.CourseModule;
import com.llmdojo.backend.entity.InterviewCompany;
import com.llmdojo.backend.entity.InterviewQuestion;
import com.llmdojo.backend.entity.InterviewTopic;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.mapper.AssetMapper;
import com.llmdojo.backend.mapper.CompanyQuestionMapper;
import com.llmdojo.backend.mapper.CourseModuleMapper;
import com.llmdojo.backend.mapper.InterviewCompanyMapper;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.mapper.InterviewTopicMapper;
import com.llmdojo.backend.mapper.LessonMapper;
import com.llmdojo.backend.service.member.MemberAccess;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** 前台面试 API:仅返回已发布内容,member 内容需登录 */
@RestController
@RequestMapping("/api/interview")
@RequiredArgsConstructor
public class InterviewController {

    public record TopicSummary(Long id, String slug, String title, String description, Integer sortOrder,
                               Long lessonId, String lessonSlug, String moduleSlug,
                               String shortLabel, String companyPhrase) {
    }

    public record QuestionSummary(Long id, String slug, String title, String level, String source,
                                  Integer sortOrder, Long topicId) {
    }

    public record TopicDetail(Long id, String slug, String title, String description,
                              Long lessonId, String lessonSlug, String moduleSlug,
                              String shortLabel, String companyPhrase,
                              List<QuestionSummary> questions) {
    }

    public record CompanyTopicChip(String slug, String shortLabel) {
    }

    public record CompanySummary(Long id, String slug, String name, String description, String logoUrl,
                                 Integer questionCount, Integer sortOrder, String category,
                                 List<CompanyTopicChip> topics) {
    }

    public record CompanyTopicDetail(Long id, String slug, String title, String shortLabel,
                                     String companyPhrase, Integer sortOrder,
                                     List<QuestionSummary> questions) {
    }

    public record CompanyDetail(Long id, String slug, String name, String description, String logoUrl,
                                Integer questionCount, String category,
                                List<CompanyTopicDetail> topics) {
    }

    public record InterviewStats(Long questionCount) {
    }

    private final InterviewTopicMapper topicMapper;
    private final InterviewQuestionMapper questionMapper;
    private final InterviewCompanyMapper companyMapper;
    private final CompanyQuestionMapper companyQuestionMapper;
    private final AssetMapper assetMapper;
    private final LessonMapper lessonMapper;
    private final CourseModuleMapper moduleMapper;

    @GetMapping("/stats")
    public ApiResponse<InterviewStats> stats() {
        Long count = questionMapper.selectCount(Wrappers.<InterviewQuestion>lambdaQuery()
                .eq(InterviewQuestion::getStatus, "published"));
        return ApiResponse.ok(new InterviewStats(count));
    }

    @GetMapping("/topics")
    public ApiResponse<List<TopicSummary>> topics() {
        List<InterviewTopic> topics = topicMapper.selectList(Wrappers.<InterviewTopic>lambdaQuery()
                .eq(InterviewTopic::getStatus, "published")
                .orderByAsc(InterviewTopic::getSortOrder).orderByAsc(InterviewTopic::getId));
        Map<Long, String[]> slugs = lessonSlugs(topics.stream().map(InterviewTopic::getLessonId)
                .filter(Objects::nonNull).collect(Collectors.toSet()));
        return ApiResponse.ok(topics.stream().map(t -> summary(t, slugs)).toList());
    }

    @GetMapping("/topics/{slug}")
    public ApiResponse<TopicDetail> topic(@PathVariable String slug) {
        InterviewTopic t = topicMapper.selectOne(Wrappers.<InterviewTopic>lambdaQuery()
                .eq(InterviewTopic::getSlug, slug).eq(InterviewTopic::getStatus, "published"));
        if (t == null) {
            throw BizException.notFound("话题不存在");
        }
        List<QuestionSummary> questions = questionMapper.selectList(Wrappers.<InterviewQuestion>lambdaQuery()
                        .eq(InterviewQuestion::getTopicId, t.getId())
                        .eq(InterviewQuestion::getStatus, "published")
                        .orderByAsc(InterviewQuestion::getSortOrder).orderByAsc(InterviewQuestion::getId))
                .stream().map(this::summary).toList();
        Map<Long, String[]> slugs = t.getLessonId() == null ? Map.of()
                : lessonSlugs(Set.of(t.getLessonId()));
        TopicSummary ts = summary(t, slugs);
        return ApiResponse.ok(new TopicDetail(t.getId(), t.getSlug(), t.getTitle(), t.getDescription(),
                ts.lessonId(), ts.lessonSlug(), ts.moduleSlug(), ts.shortLabel(), ts.companyPhrase(),
                questions));
    }

    @GetMapping("/questions/{slug}")
    public ApiResponse<InterviewQuestion> question(@PathVariable String slug, HttpServletRequest request) {
        InterviewQuestion q = questionMapper.selectOne(Wrappers.<InterviewQuestion>lambdaQuery()
                .eq(InterviewQuestion::getSlug, slug).eq(InterviewQuestion::getStatus, "published"));
        if (q == null) {
            throw BizException.notFound("题目不存在");
        }
        MemberAccess.requireIfMember(q.getVisibility(), request);
        return ApiResponse.ok(q);
    }

    @GetMapping("/companies")
    public ApiResponse<List<CompanySummary>> companies() {
        List<InterviewCompany> companies = companyMapper.selectList(Wrappers.<InterviewCompany>lambdaQuery()
                .eq(InterviewCompany::getStatus, "published")
                .orderByAsc(InterviewCompany::getSortOrder).orderByAsc(InterviewCompany::getId));
        List<Long> companyIds = companies.stream().map(InterviewCompany::getId).toList();
        List<CompanyQuestion> cqs = companyIds.isEmpty() ? List.of() : companyQuestionMapper.selectList(
                Wrappers.<CompanyQuestion>lambdaQuery().in(CompanyQuestion::getCompanyId, companyIds)
                        .orderByAsc(CompanyQuestion::getSortOrder));
        Map<Long, List<Long>> qidsByCompany = new HashMap<>();
        for (CompanyQuestion cq : cqs) {
            qidsByCompany.computeIfAbsent(cq.getCompanyId(), k -> new ArrayList<>()).add(cq.getQuestionId());
        }
        Set<Long> allQids = cqs.stream().map(CompanyQuestion::getQuestionId).collect(Collectors.toSet());
        Map<Long, Long> questionTopic = allQids.isEmpty() ? Map.of() : questionMapper.selectList(
                        Wrappers.<InterviewQuestion>lambdaQuery().in(InterviewQuestion::getId, allQids))
                .stream().collect(Collectors.toMap(InterviewQuestion::getId,
                        q -> q.getTopicId() == null ? -1L : q.getTopicId()));
        Set<Long> topicIds = questionTopic.values().stream().filter(id -> id > 0)
                .collect(Collectors.toSet());
        Map<Long, InterviewTopic> topicById = topicIds.isEmpty() ? Map.of() : topicMapper.selectList(
                        Wrappers.<InterviewTopic>lambdaQuery().in(InterviewTopic::getId, topicIds)
                                .eq(InterviewTopic::getStatus, "published"))
                .stream().collect(Collectors.toMap(InterviewTopic::getId, t -> t));
        Map<Long, List<CompanyTopicChip>> chipsByCompany = new HashMap<>();
        for (Map.Entry<Long, List<Long>> e : qidsByCompany.entrySet()) {
            List<CompanyTopicChip> chips = e.getValue().stream().map(questionTopic::get)
                    .filter(Objects::nonNull).filter(id -> id > 0).distinct()
                    .map(topicById::get).filter(Objects::nonNull)
                    .sorted(Comparator.comparing((InterviewTopic t) -> t.getSortOrder() == null ? 0 : t.getSortOrder())
                            .thenComparing(InterviewTopic::getId))
                    .map(t -> new CompanyTopicChip(t.getSlug(), t.getShortLabel()))
                    .toList();
            chipsByCompany.put(e.getKey(), chips);
        }
        return ApiResponse.ok(companies.stream()
                .map(c -> companySummary(c, chipsByCompany.getOrDefault(c.getId(), List.of())))
                .toList());
    }

    @GetMapping("/companies/{slug}")
    public ApiResponse<CompanyDetail> company(@PathVariable String slug) {
        InterviewCompany c = companyMapper.selectOne(Wrappers.<InterviewCompany>lambdaQuery()
                .eq(InterviewCompany::getSlug, slug).eq(InterviewCompany::getStatus, "published"));
        if (c == null) {
            throw BizException.notFound("公司不存在");
        }
        List<Long> qids = companyQuestionIds(c.getId());
        List<InterviewQuestion> questions = qids.isEmpty() ? List.of() : questionMapper.selectList(
                        Wrappers.<InterviewQuestion>lambdaQuery().in(InterviewQuestion::getId, qids))
                .stream().filter(q -> "published".equals(q.getStatus()))
                .sorted(Comparator.comparingInt(q -> qids.indexOf(q.getId())))
                .toList();

        // 按话题分组:分区顺序按话题 sort_order,区内保持 company_questions 顺序
        Map<Long, InterviewTopic> topicById = questions.isEmpty() ? Map.of() : topicMapper.selectList(
                        Wrappers.<InterviewTopic>lambdaQuery()
                                .in(InterviewTopic::getId, questions.stream().map(InterviewQuestion::getTopicId)
                                        .collect(Collectors.toSet())))
                .stream().collect(Collectors.toMap(InterviewTopic::getId, t -> t));
        Map<Long, List<QuestionSummary>> byTopic = new LinkedHashMap<>();
        for (InterviewQuestion q : questions) {
            byTopic.computeIfAbsent(q.getTopicId(), k -> new ArrayList<>()).add(summary(q));
        }
        List<CompanyTopicDetail> topics = byTopic.entrySet().stream()
                .sorted(Comparator.comparing((Map.Entry<Long, List<QuestionSummary>> e) -> {
                    InterviewTopic t = topicById.get(e.getKey());
                    if (t == null) return 0;
                    return t.getSortOrder() == null ? 0 : t.getSortOrder();
                }).thenComparing(Map.Entry::getKey))
                .map(e -> {
                    InterviewTopic t = topicById.get(e.getKey());
                    if (t == null) {
                        return new CompanyTopicDetail(e.getKey(), null, null, null, null, null, e.getValue());
                    }
                    return new CompanyTopicDetail(t.getId(), t.getSlug(), t.getTitle(), t.getShortLabel(),
                            t.getCompanyPhrase(), t.getSortOrder(), e.getValue());
                })
                .toList();

        CompanySummary cs = companySummary(c, List.of());
        return ApiResponse.ok(new CompanyDetail(c.getId(), c.getSlug(), c.getName(), c.getDescription(),
                cs.logoUrl(), cs.questionCount(), cs.category(), topics));
    }

    private TopicSummary summary(InterviewTopic t, Map<Long, String[]> slugs) {
        String[] s = t.getLessonId() == null ? null : slugs.get(t.getLessonId());
        return new TopicSummary(t.getId(), t.getSlug(), t.getTitle(), t.getDescription(), t.getSortOrder(),
                t.getLessonId(), s == null ? null : s[0], s == null ? null : s[1],
                t.getShortLabel(), t.getCompanyPhrase());
    }

    private QuestionSummary summary(InterviewQuestion q) {
        return new QuestionSummary(q.getId(), q.getSlug(), q.getTitle(), q.getLevel(), q.getSource(),
                q.getSortOrder(), q.getTopicId());
    }

    /** lessonId -> [lessonSlug, moduleSlug] */
    private Map<Long, String[]> lessonSlugs(Collection<Long> lessonIds) {
        if (lessonIds.isEmpty()) return Map.of();
        List<Lesson> lessons = lessonMapper.selectList(Wrappers.<Lesson>lambdaQuery()
                .in(Lesson::getId, lessonIds));
        Set<Long> moduleIds = lessons.stream().map(Lesson::getModuleId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, String> moduleSlugs = moduleIds.isEmpty() ? Map.of() : moduleMapper.selectList(
                        Wrappers.<CourseModule>lambdaQuery().in(CourseModule::getId, moduleIds))
                .stream().collect(Collectors.toMap(CourseModule::getId, CourseModule::getSlug));
        Map<Long, String[]> out = new HashMap<>();
        for (Lesson l : lessons) {
            out.put(l.getId(), new String[]{l.getSlug(),
                    l.getModuleId() == null ? null : moduleSlugs.get(l.getModuleId())});
        }
        return out;
    }

    private List<Long> companyQuestionIds(Long companyId) {
        return companyQuestionMapper.selectObjs(Wrappers.<CompanyQuestion>lambdaQuery()
                        .select(CompanyQuestion::getQuestionId)
                        .eq(CompanyQuestion::getCompanyId, companyId)
                        .orderByAsc(CompanyQuestion::getSortOrder))
                .stream().map(o -> ((Number) o).longValue()).toList();
    }

    private CompanySummary companySummary(InterviewCompany c, List<CompanyTopicChip> chips) {
        String logoUrl = null;
        if (c.getLogoAssetId() != null) {
            Asset a = assetMapper.selectById(c.getLogoAssetId());
            if (a != null) {
                logoUrl = a.getUrlPath();
            }
        }
        int count = c.getMetaJson() == null ? 0 : c.getMetaJson().path("question_count").asInt(0);
        String category = c.getMetaJson() == null ? null
                : c.getMetaJson().path("category").asText(null);
        return new CompanySummary(c.getId(), c.getSlug(), c.getName(), c.getDescription(), logoUrl, count,
                c.getSortOrder(), category, chips);
    }
}
