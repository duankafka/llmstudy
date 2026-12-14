package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.InterviewQuestion;
import com.llmdojo.backend.entity.InterviewTopic;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.mapper.InterviewTopicMapper;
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

/** 面试题目管理:必须属于某个话题 */
@RestController
@RequestMapping("/api/admin/interview-questions")
@RequiredArgsConstructor
public class AdminInterviewQuestionController {

    public record QuestionRequest(@NotNull Long topicId, @NotBlank String slug, @NotBlank String title,
                                  String blurb, String bodyMd,
                                  @Pattern(regexp = "junior|mid-level|senior") String level,
                                  String source, Integer sortOrder,
                                  @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final InterviewQuestionMapper questionMapper;
    private final InterviewTopicMapper topicMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('interview-question:view')")
    @GetMapping
    public ApiResponse<Page<InterviewQuestion>> list(@RequestParam(defaultValue = "1") long page,
                                                     @RequestParam(defaultValue = "20") long size,
                                                     @RequestParam(required = false) Long topicId,
                                                     @RequestParam(required = false) String level,
                                                     @RequestParam(required = false) String keyword,
                                                     @RequestParam(required = false) String status) {
        return ApiResponse.ok(questionMapper.selectPage(new Page<>(page, size),
                Wrappers.<InterviewQuestion>lambdaQuery()
                        .eq(topicId != null, InterviewQuestion::getTopicId, topicId)
                        .eq(StringUtils.hasText(level), InterviewQuestion::getLevel, level)
                        .eq(StringUtils.hasText(status), InterviewQuestion::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(InterviewQuestion::getTitle, keyword)
                                .or().like(InterviewQuestion::getSlug, keyword))
                        .orderByAsc(InterviewQuestion::getTopicId)
                        .orderByAsc(InterviewQuestion::getSortOrder)
                        .orderByAsc(InterviewQuestion::getId)));
    }

    @PreAuthorize("hasAuthority('interview-question:view')")
    @GetMapping("/{id}")
    public ApiResponse<InterviewQuestion> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('interview-question:write')")
    public ApiResponse<InterviewQuestion> create(@Valid @RequestBody QuestionRequest req,
                                                 HttpServletRequest request) {
        requireTopic(req.topicId());
        checkSlugUnique(req.slug().trim(), null);
        InterviewQuestion q = new InterviewQuestion();
        q.setTopicId(req.topicId());
        q.setSlug(req.slug().trim());
        q.setTitle(req.title().trim());
        q.setBlurb(req.blurb());
        q.setBodyMd(req.bodyMd());
        q.setLevel(req.level());
        q.setSource(req.source());
        q.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        q.setStatus("draft");
        q.setVisibility(req.visibility() == null ? "public" : req.visibility());
        q.setEditorId(AdminSupport.adminId(request));
        questionMapper.insert(q);
        auditService.record(request, "create", "interview_question", q.getId(), null);
        return ApiResponse.ok(q);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('interview-question:write')")
    public ApiResponse<InterviewQuestion> update(@PathVariable Long id, @RequestBody InterviewQuestion body,
                                                 HttpServletRequest request) {
        require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setMetaJson(null); // 元数据由迁移/系统维护
        body.setEditorId(AdminSupport.adminId(request));
        questionMapper.updateById(body);
        auditService.record(request, "update", "interview_question", id, null);
        return ApiResponse.ok(questionMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('interview-question:write')")
    @RequireRecentAuth
    public ApiResponse<InterviewQuestion> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                                    HttpServletRequest request) {
        InterviewQuestion q = require(id);
        if (!req.status().equals(q.getStatus())) {
            InterviewQuestion patch = new InterviewQuestion();
            patch.setId(id);
            patch.setStatus(req.status());
            questionMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "interview_question", id, AuditService.diff(q.getStatus(), req.status()));
        }
        return ApiResponse.ok(questionMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('interview-question:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        questionMapper.deleteById(id);   // 公司-题目链接级联删除
        auditService.record(request, "delete", "interview_question", id, null);
        return ApiResponse.ok();
    }

    private InterviewQuestion require(Long id) {
        InterviewQuestion q = questionMapper.selectById(id);
        if (q == null) {
            throw BizException.notFound("题目不存在");
        }
        return q;
    }

    private void requireTopic(Long topicId) {
        InterviewTopic t = topicMapper.selectById(topicId);
        if (t == null) {
            throw BizException.badRequest("所属话题不存在");
        }
    }

    private void checkSlugUnique(String slug, Long excludeId) {
        InterviewQuestion dup = questionMapper.selectOne(Wrappers.<InterviewQuestion>lambdaQuery()
                .eq(InterviewQuestion::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("slug 已存在");
        }
    }
}
