package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.CourseModule;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.mapper.CourseModuleMapper;
import com.llmdojo.backend.mapper.LessonMapper;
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

/** 课程管理:属于某个模块,发布/删除需近期强验证 */
@RestController
@RequestMapping("/api/admin/lessons")
@RequiredArgsConstructor
public class AdminLessonController {

    public record LessonRequest(@NotNull Long moduleId, @NotBlank String slug, @NotBlank String title,
                                String blurb, List<String> abilities, String sourcesMd,
                                @Pattern(regexp = "beginner|intermediate|advanced") String level,
                                Integer durationMin, Integer sortOrder,
                                @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final LessonMapper lessonMapper;
    private final CourseModuleMapper moduleMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('lesson:view')")
    @GetMapping
    public ApiResponse<Page<Lesson>> list(@RequestParam(defaultValue = "1") long page,
                                          @RequestParam(defaultValue = "20") long size,
                                          @RequestParam(required = false) Long moduleId,
                                          @RequestParam(required = false) String keyword,
                                          @RequestParam(required = false) String status) {
        Page<Lesson> result = lessonMapper.selectPage(new Page<>(page, size),
                Wrappers.<Lesson>lambdaQuery()
                        .eq(moduleId != null, Lesson::getModuleId, moduleId)
                        .eq(StringUtils.hasText(status), Lesson::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(Lesson::getTitle, keyword)
                                .or().like(Lesson::getSlug, keyword))
                        .orderByAsc(Lesson::getModuleId).orderByAsc(Lesson::getSortOrder)
                        .orderByAsc(Lesson::getId));
        fillModuleTitles(result.getRecords());
        return ApiResponse.ok(result);
    }

    @PreAuthorize("hasAuthority('lesson:view')")
    @GetMapping("/{id}")
    public ApiResponse<Lesson> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('lesson:write')")
    public ApiResponse<Lesson> create(@Valid @RequestBody LessonRequest req, HttpServletRequest request) {
        requireModule(req.moduleId());
        checkSlugUnique(req.moduleId(), req.slug().trim(), null);
        Lesson l = new Lesson();
        l.setModuleId(req.moduleId());
        l.setSlug(req.slug().trim());
        l.setTitle(req.title().trim());
        l.setBlurb(req.blurb());
        l.setAbilities(req.abilities());
        l.setSourcesMd(req.sourcesMd());
        l.setLevel(req.level());
        l.setDurationMin(req.durationMin());
        l.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        l.setStatus("draft");
        l.setVisibility(req.visibility() == null ? "public" : req.visibility());
        l.setEditorId(AdminSupport.adminId(request));
        lessonMapper.insert(l);
        auditService.record(request, "create", "lesson", l.getId(), null);
        return ApiResponse.ok(l);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('lesson:write')")
    public ApiResponse<Lesson> update(@PathVariable Long id, @RequestBody Lesson body, HttpServletRequest request) {
        Lesson old = require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getModuleId() == null ? old.getModuleId() : body.getModuleId(),
                    body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setEditorId(AdminSupport.adminId(request));
        lessonMapper.updateById(body);
        auditService.record(request, "update", "lesson", id, null);
        return ApiResponse.ok(lessonMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('lesson:write')")
    @RequireRecentAuth
    public ApiResponse<Lesson> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                         HttpServletRequest request) {
        Lesson l = require(id);
        if (!req.status().equals(l.getStatus())) {
            Lesson patch = new Lesson();
            patch.setId(id);
            patch.setStatus(req.status());
            lessonMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "lesson", id, AuditService.diff(l.getStatus(), req.status()));
        }
        return ApiResponse.ok(lessonMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('lesson:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        lessonMapper.deleteById(id);   // 级联删除 lesson_topics
        auditService.record(request, "delete", "lesson", id, null);
        return ApiResponse.ok();
    }

    private void fillModuleTitles(List<Lesson> lessons) {
        if (lessons.isEmpty()) {
            return;
        }
        Set<Long> moduleIds = lessons.stream().map(Lesson::getModuleId).collect(Collectors.toSet());
        Map<Long, String> titles = moduleMapper.selectBatchIds(moduleIds).stream()
                .collect(Collectors.toMap(CourseModule::getId, CourseModule::getTitle, (a, b) -> a));
        lessons.forEach(l -> l.setModuleTitle(titles.get(l.getModuleId())));
    }

    private Lesson require(Long id) {
        Lesson l = lessonMapper.selectById(id);
        if (l == null) {
            throw BizException.notFound("课程不存在");
        }
        return l;
    }

    private void requireModule(Long moduleId) {
        CourseModule m = moduleMapper.selectById(moduleId);
        if (m == null) {
            throw BizException.badRequest("所属模块不存在");
        }
    }

    private void checkSlugUnique(Long moduleId, String slug, Long excludeId) {
        Lesson dup = lessonMapper.selectOne(Wrappers.<Lesson>lambdaQuery()
                .eq(Lesson::getModuleId, moduleId).eq(Lesson::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("同模块下 slug 已存在");
        }
    }
}
