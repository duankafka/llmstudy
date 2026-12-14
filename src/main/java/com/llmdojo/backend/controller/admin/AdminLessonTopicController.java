package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.entity.LessonTopic;
import com.llmdojo.backend.mapper.LessonMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AdminSupport;
import com.llmdojo.backend.service.admin.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** 课程主题管理:正文 member-only,默认 visibility=member */
@RestController
@RequestMapping("/api/admin/lesson-topics")
@RequiredArgsConstructor
public class AdminLessonTopicController {

    public record TopicRequest(@NotNull Long lessonId, @NotBlank String slug, @NotBlank String title,
                               String bodyMd, Integer sortOrder,
                               @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final LessonTopicMapper topicMapper;
    private final LessonMapper lessonMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('lesson-topic:view')")
    @GetMapping
    public ApiResponse<Page<LessonTopic>> list(@RequestParam(defaultValue = "1") long page,
                                               @RequestParam(defaultValue = "20") long size,
                                               @RequestParam(required = false) Long lessonId,
                                               @RequestParam(required = false) String keyword,
                                               @RequestParam(required = false) String status) {
        Page<LessonTopic> result = topicMapper.selectPage(new Page<>(page, size),
                Wrappers.<LessonTopic>lambdaQuery()
                        .eq(lessonId != null, LessonTopic::getLessonId, lessonId)
                        .eq(StringUtils.hasText(status), LessonTopic::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(LessonTopic::getTitle, keyword)
                                .or().like(LessonTopic::getSlug, keyword))
                        .orderByAsc(LessonTopic::getLessonId).orderByAsc(LessonTopic::getSortOrder)
                        .orderByAsc(LessonTopic::getId));
        fillLessonTitles(result.getRecords());
        return ApiResponse.ok(result);
    }

    @PreAuthorize("hasAuthority('lesson-topic:view')")
    @GetMapping("/{id}")
    public ApiResponse<LessonTopic> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('lesson-topic:write')")
    public ApiResponse<LessonTopic> create(@Valid @RequestBody TopicRequest req, HttpServletRequest request) {
        requireLesson(req.lessonId());
        checkSlugUnique(req.lessonId(), req.slug().trim(), null);
        LessonTopic t = new LessonTopic();
        t.setLessonId(req.lessonId());
        t.setSlug(req.slug().trim());
        t.setTitle(req.title().trim());
        t.setBodyMd(req.bodyMd());
        t.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        t.setStatus("draft");
        t.setVisibility(req.visibility() == null ? "member" : req.visibility());
        t.setEditorId(AdminSupport.adminId(request));
        topicMapper.insert(t);
        auditService.record(request, "create", "lesson_topic", t.getId(), null);
        return ApiResponse.ok(t);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('lesson-topic:write')")
    public ApiResponse<LessonTopic> update(@PathVariable Long id, @RequestBody LessonTopic body,
                                           HttpServletRequest request) {
        LessonTopic old = require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getLessonId() == null ? old.getLessonId() : body.getLessonId(),
                    body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setEditorId(AdminSupport.adminId(request));
        topicMapper.updateById(body);
        auditService.record(request, "update", "lesson_topic", id, null);
        return ApiResponse.ok(topicMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('lesson-topic:write')")
    @RequireRecentAuth
    public ApiResponse<LessonTopic> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                              HttpServletRequest request) {
        LessonTopic t = require(id);
        if (!req.status().equals(t.getStatus())) {
            LessonTopic patch = new LessonTopic();
            patch.setId(id);
            patch.setStatus(req.status());
            topicMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "lesson_topic", id, AuditService.diff(t.getStatus(), req.status()));
        }
        return ApiResponse.ok(topicMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('lesson-topic:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        topicMapper.deleteById(id);
        auditService.record(request, "delete", "lesson_topic", id, null);
        return ApiResponse.ok();
    }

    private void fillLessonTitles(List<LessonTopic> topics) {
        if (topics.isEmpty()) {
            return;
        }
        Set<Long> lessonIds = topics.stream().map(LessonTopic::getLessonId).collect(Collectors.toSet());
        Map<Long, String> titles = lessonMapper.selectBatchIds(lessonIds).stream()
                .collect(Collectors.toMap(Lesson::getId, Lesson::getTitle, (a, b) -> a));
        topics.forEach(t -> t.setLessonTitle(titles.get(t.getLessonId())));
    }

    private LessonTopic require(Long id) {
        LessonTopic t = topicMapper.selectById(id);
        if (t == null) {
            throw BizException.notFound("主题不存在");
        }
        return t;
    }

    private void requireLesson(Long lessonId) {
        Lesson l = lessonMapper.selectById(lessonId);
        if (l == null) {
            throw BizException.badRequest("所属课程不存在");
        }
    }

    private void checkSlugUnique(Long lessonId, String slug, Long excludeId) {
        LessonTopic dup = topicMapper.selectOne(Wrappers.<LessonTopic>lambdaQuery()
                .eq(LessonTopic::getLessonId, lessonId).eq(LessonTopic::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("同课程下 slug 已存在");
        }
    }
}
