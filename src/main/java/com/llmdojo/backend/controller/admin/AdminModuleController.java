package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.CourseModule;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.entity.LessonTopic;
import com.llmdojo.backend.mapper.CourseModuleMapper;
import com.llmdojo.backend.mapper.LessonMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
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

import java.util.List;

/** 课程模块管理:发布时把课程统计缓存进 meta_json */
@RestController
@RequestMapping("/api/admin/modules")
@RequiredArgsConstructor
public class AdminModuleController {

    public record ModuleRequest(@NotBlank String slug, @NotBlank String title,
                                String description, Integer sortOrder) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final CourseModuleMapper moduleMapper;
    private final LessonMapper lessonMapper;
    private final LessonTopicMapper topicMapper;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    @PreAuthorize("hasAuthority('module:view')")
    @GetMapping
    public ApiResponse<Page<CourseModule>> list(@RequestParam(defaultValue = "1") long page,
                                                @RequestParam(defaultValue = "20") long size,
                                                @RequestParam(required = false) String keyword,
                                                @RequestParam(required = false) String status) {
        return ApiResponse.ok(moduleMapper.selectPage(new Page<>(page, size),
                Wrappers.<CourseModule>lambdaQuery()
                        .eq(StringUtils.hasText(status), CourseModule::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(CourseModule::getTitle, keyword)
                                .or().like(CourseModule::getSlug, keyword))
                        .orderByAsc(CourseModule::getSortOrder).orderByAsc(CourseModule::getId)));
    }

    @PreAuthorize("hasAuthority('module:view')")
    @GetMapping("/{id}")
    public ApiResponse<CourseModule> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('module:write')")
    public ApiResponse<CourseModule> create(@Valid @RequestBody ModuleRequest req, HttpServletRequest request) {
        checkSlugUnique(req.slug().trim(), null);
        CourseModule m = new CourseModule();
        m.setSlug(req.slug().trim());
        m.setTitle(req.title().trim());
        m.setDescription(req.description());
        m.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        m.setStatus("draft");
        m.setEditorId(AdminSupport.adminId(request));
        moduleMapper.insert(m);
        auditService.record(request, "create", "module", m.getId(), null);
        return ApiResponse.ok(m);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('module:write')")
    public ApiResponse<CourseModule> update(@PathVariable Long id, @RequestBody CourseModule body,
                                            HttpServletRequest request) {
        require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setMetaJson(null); // 统计由发布时重算
        body.setEditorId(AdminSupport.adminId(request));
        moduleMapper.updateById(body);
        auditService.record(request, "update", "module", id, null);
        return ApiResponse.ok(moduleMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('module:write')")
    @RequireRecentAuth
    public ApiResponse<CourseModule> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                               HttpServletRequest request) {
        CourseModule m = require(id);
        if (!req.status().equals(m.getStatus())) {
            CourseModule patch = new CourseModule();
            patch.setId(id);
            patch.setStatus(req.status());
            if ("published".equals(req.status())) {
                patch.setMetaJson(publishStats(id));
            }
            moduleMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "module", id, AuditService.diff(m.getStatus(), req.status()));
        }
        return ApiResponse.ok(moduleMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('module:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        moduleMapper.deleteById(id);   // 级联删除 lessons/lesson_topics
        auditService.record(request, "delete", "module", id, null);
        return ApiResponse.ok();
    }

    /** 发布时缓存:{lesson_count, topic_count, duration_min} */
    private ObjectNode publishStats(Long moduleId) {
        long lessons = lessonMapper.selectCount(Wrappers.<Lesson>lambdaQuery()
                .eq(Lesson::getModuleId, moduleId).eq(Lesson::getStatus, "published"));
        List<Long> lessonIds = lessonMapper.selectObjs(Wrappers.<Lesson>lambdaQuery()
                        .select(Lesson::getId).eq(Lesson::getModuleId, moduleId))
                .stream().map(o -> ((Number) o).longValue()).toList();
        long topics = lessonIds.isEmpty() ? 0 : topicMapper.selectCount(Wrappers.<LessonTopic>lambdaQuery()
                .in(LessonTopic::getLessonId, lessonIds).eq(LessonTopic::getStatus, "published"));
        int duration = lessonMapper.selectList(Wrappers.<Lesson>lambdaQuery()
                        .eq(Lesson::getModuleId, moduleId).eq(Lesson::getStatus, "published"))
                .stream().mapToInt(l -> l.getDurationMin() == null ? 0 : l.getDurationMin()).sum();
        return objectMapper.createObjectNode()
                .put("lesson_count", lessons)
                .put("topic_count", topics)
                .put("duration_min", duration);
    }

    private CourseModule require(Long id) {
        CourseModule m = moduleMapper.selectById(id);
        if (m == null) {
            throw BizException.notFound("模块不存在");
        }
        return m;
    }

    private void checkSlugUnique(String slug, Long excludeId) {
        CourseModule dup = moduleMapper.selectOne(Wrappers.<CourseModule>lambdaQuery()
                .eq(CourseModule::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("slug 已存在");
        }
    }
}
