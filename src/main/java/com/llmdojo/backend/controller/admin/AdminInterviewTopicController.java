package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.InterviewTopic;
import com.llmdojo.backend.mapper.InterviewTopicMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AdminSupport;
import com.llmdojo.backend.service.admin.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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

/** 面试话题管理:可关联课程(1:1),也可独立存在 */
@RestController
@RequestMapping("/api/admin/interview-topics")
@RequiredArgsConstructor
public class AdminInterviewTopicController {

    public record TopicRequest(@NotBlank String slug, @NotBlank String title, String description,
                               Long lessonId, Integer sortOrder, String shortLabel, String companyPhrase,
                               @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final InterviewTopicMapper topicMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('interview-topic:view')")
    @GetMapping
    public ApiResponse<Page<InterviewTopic>> list(@RequestParam(defaultValue = "1") long page,
                                                  @RequestParam(defaultValue = "20") long size,
                                                  @RequestParam(required = false) String keyword,
                                                  @RequestParam(required = false) String status) {
        return ApiResponse.ok(topicMapper.selectPage(new Page<>(page, size),
                Wrappers.<InterviewTopic>lambdaQuery()
                        .eq(StringUtils.hasText(status), InterviewTopic::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(InterviewTopic::getTitle, keyword)
                                .or().like(InterviewTopic::getSlug, keyword))
                        .orderByAsc(InterviewTopic::getSortOrder).orderByAsc(InterviewTopic::getId)));
    }

    @PreAuthorize("hasAuthority('interview-topic:view')")
    @GetMapping("/{id}")
    public ApiResponse<InterviewTopic> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('interview-topic:write')")
    public ApiResponse<InterviewTopic> create(@Valid @RequestBody TopicRequest req, HttpServletRequest request) {
        checkSlugUnique(req.slug().trim(), null);
        InterviewTopic t = new InterviewTopic();
        t.setSlug(req.slug().trim());
        t.setTitle(req.title().trim());
        t.setDescription(req.description());
        t.setLessonId(req.lessonId());
        t.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        t.setShortLabel(req.shortLabel());
        t.setCompanyPhrase(req.companyPhrase());
        t.setStatus("draft");
        t.setVisibility(req.visibility() == null ? "public" : req.visibility());
        t.setEditorId(AdminSupport.adminId(request));
        topicMapper.insert(t);
        auditService.record(request, "create", "interview_topic", t.getId(), null);
        return ApiResponse.ok(t);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('interview-topic:write')")
    public ApiResponse<InterviewTopic> update(@PathVariable Long id, @RequestBody InterviewTopic body,
                                              HttpServletRequest request) {
        require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setEditorId(AdminSupport.adminId(request));
        topicMapper.updateById(body);
        auditService.record(request, "update", "interview_topic", id, null);
        return ApiResponse.ok(topicMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('interview-topic:write')")
    @RequireRecentAuth
    public ApiResponse<InterviewTopic> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                                 HttpServletRequest request) {
        InterviewTopic t = require(id);
        if (!req.status().equals(t.getStatus())) {
            InterviewTopic patch = new InterviewTopic();
            patch.setId(id);
            patch.setStatus(req.status());
            topicMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "interview_topic", id, AuditService.diff(t.getStatus(), req.status()));
        }
        return ApiResponse.ok(topicMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('interview-topic:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        topicMapper.deleteById(id);   // 级联删除题目,lesson_id 侧 SET NULL
        auditService.record(request, "delete", "interview_topic", id, null);
        return ApiResponse.ok();
    }

    private InterviewTopic require(Long id) {
        InterviewTopic t = topicMapper.selectById(id);
        if (t == null) {
            throw BizException.notFound("话题不存在");
        }
        return t;
    }

    private void checkSlugUnique(String slug, Long excludeId) {
        InterviewTopic dup = topicMapper.selectOne(Wrappers.<InterviewTopic>lambdaQuery()
                .eq(InterviewTopic::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("slug 已存在");
        }
    }
}
