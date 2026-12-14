package com.llmdojo.backend.controller.member;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.CourseModule;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.entity.LessonTopic;
import com.llmdojo.backend.mapper.CourseModuleMapper;
import com.llmdojo.backend.mapper.LessonMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
import com.llmdojo.backend.service.member.MemberAccess;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 前台课程 API:仅返回已发布内容,member 内容需登录 */
@RestController
@RequestMapping("/api/learn")
@RequiredArgsConstructor
public class LearnController {

    public record LessonSummary(Long id, String slug, String title, String blurb, String level,
                                Integer durationMin, Integer sortOrder) {
    }

    public record ModuleDetail(Long id, String slug, String title, String description,
                               String status, List<LessonSummary> lessons) {
    }

    public record TopicSummary(Long id, String slug, String title, Integer sortOrder) {
    }

    public record LearnStats(Long lessonCount, Long topicCount) {
    }

    public record LessonDetail(Long id, String slug, String title, String blurb, List<String> abilities,
                               String sourcesMd, String level, Integer durationMin,
                               List<TopicSummary> topics) {
    }

    private final CourseModuleMapper moduleMapper;
    private final LessonMapper lessonMapper;
    private final LessonTopicMapper topicMapper;

    @GetMapping("/stats")
    public ApiResponse<LearnStats> stats() {
        return ApiResponse.ok(new LearnStats(
                lessonMapper.selectCount(Wrappers.<Lesson>lambdaQuery().eq(Lesson::getStatus, "published")),
                topicMapper.selectCount(Wrappers.<LessonTopic>lambdaQuery().eq(LessonTopic::getStatus, "published"))));
    }

    @GetMapping("/modules")
    public ApiResponse<List<CourseModule>> modules() {
        return ApiResponse.ok(moduleMapper.selectList(Wrappers.<CourseModule>lambdaQuery()
                .eq(CourseModule::getStatus, "published")
                .orderByAsc(CourseModule::getSortOrder).orderByAsc(CourseModule::getId)));
    }

    @GetMapping("/modules/{moduleSlug}")
    public ApiResponse<ModuleDetail> module(@PathVariable String moduleSlug) {
        CourseModule m = publishedModule(moduleSlug);
        List<LessonSummary> lessons = lessonMapper.selectList(Wrappers.<Lesson>lambdaQuery()
                        .eq(Lesson::getModuleId, m.getId()).eq(Lesson::getStatus, "published")
                        .orderByAsc(Lesson::getSortOrder).orderByAsc(Lesson::getId))
                .stream().map(l -> new LessonSummary(l.getId(), l.getSlug(), l.getTitle(), l.getBlurb(),
                        l.getLevel(), l.getDurationMin(), l.getSortOrder())).toList();
        return ApiResponse.ok(new ModuleDetail(m.getId(), m.getSlug(), m.getTitle(), m.getDescription(),
                m.getStatus(), lessons));
    }

    @GetMapping("/modules/{moduleSlug}/lessons/{lessonSlug}")
    public ApiResponse<LessonDetail> lesson(@PathVariable String moduleSlug, @PathVariable String lessonSlug,
                                            HttpServletRequest request) {
        CourseModule m = publishedModule(moduleSlug);
        Lesson l = lessonMapper.selectOne(Wrappers.<Lesson>lambdaQuery()
                .eq(Lesson::getModuleId, m.getId()).eq(Lesson::getSlug, lessonSlug)
                .eq(Lesson::getStatus, "published"));
        if (l == null) {
            throw BizException.notFound("课程不存在");
        }
        MemberAccess.requireIfMember(l.getVisibility(), request);
        List<TopicSummary> topics = topicMapper.selectList(Wrappers.<LessonTopic>lambdaQuery()
                        .eq(LessonTopic::getLessonId, l.getId()).eq(LessonTopic::getStatus, "published")
                        .orderByAsc(LessonTopic::getSortOrder).orderByAsc(LessonTopic::getId))
                .stream().map(t -> new TopicSummary(t.getId(), t.getSlug(), t.getTitle(), t.getSortOrder()))
                .toList();
        return ApiResponse.ok(new LessonDetail(l.getId(), l.getSlug(), l.getTitle(), l.getBlurb(),
                l.getAbilities(), l.getSourcesMd(), l.getLevel(), l.getDurationMin(), topics));
    }

    @GetMapping("/topics/{id}")
    public ApiResponse<LessonTopic> topic(@PathVariable Long id, HttpServletRequest request) {
        LessonTopic t = topicMapper.selectById(id);
        if (t == null || !"published".equals(t.getStatus())) {
            throw BizException.notFound("主题不存在");
        }
        Lesson l = lessonMapper.selectById(t.getLessonId());
        if (l == null || !"published".equals(l.getStatus())) {
            throw BizException.notFound("主题不存在");
        }
        MemberAccess.requireIfMember(
                "member".equals(t.getVisibility()) || "member".equals(l.getVisibility()) ? "member" : "public",
                request);
        return ApiResponse.ok(t);
    }

    private CourseModule publishedModule(String slug) {
        CourseModule m = moduleMapper.selectOne(Wrappers.<CourseModule>lambdaQuery()
                .eq(CourseModule::getSlug, slug).eq(CourseModule::getStatus, "published"));
        if (m == null) {
            throw BizException.notFound("模块不存在");
        }
        return m;
    }
}
