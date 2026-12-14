package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.JsonNode;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.GlossaryEntry;
import com.llmdojo.backend.mapper.GlossaryEntryMapper;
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

/** 术语表管理 */
@RestController
@RequestMapping("/api/admin/glossary")
@RequiredArgsConstructor
public class AdminGlossaryController {

    public record EntryRequest(@NotBlank String slug, @NotBlank String term, String blurb,
                               String bodyMd, List<String> tags, JsonNode taughtAt,
                               List<String> questionSlugs, Integer sortOrder,
                               @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final GlossaryEntryMapper glossaryMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('glossary:view')")
    @GetMapping
    public ApiResponse<Page<GlossaryEntry>> list(@RequestParam(defaultValue = "1") long page,
                                                 @RequestParam(defaultValue = "20") long size,
                                                 @RequestParam(required = false) String keyword,
                                                 @RequestParam(required = false) String status) {
        return ApiResponse.ok(glossaryMapper.selectPage(new Page<>(page, size),
                Wrappers.<GlossaryEntry>lambdaQuery()
                        .eq(StringUtils.hasText(status), GlossaryEntry::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(GlossaryEntry::getTerm, keyword)
                                .or().like(GlossaryEntry::getSlug, keyword))
                        .orderByAsc(GlossaryEntry::getSortOrder).orderByAsc(GlossaryEntry::getId)));
    }

    @PreAuthorize("hasAuthority('glossary:view')")
    @GetMapping("/{id}")
    public ApiResponse<GlossaryEntry> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('glossary:write')")
    public ApiResponse<GlossaryEntry> create(@Valid @RequestBody EntryRequest req, HttpServletRequest request) {
        checkSlugUnique(req.slug().trim(), null);
        GlossaryEntry e = new GlossaryEntry();
        e.setSlug(req.slug().trim());
        e.setTerm(req.term().trim());
        e.setBlurb(req.blurb());
        e.setBodyMd(req.bodyMd());
        e.setTags(req.tags());
        e.setTaughtAt(req.taughtAt());
        e.setQuestionSlugs(req.questionSlugs());
        e.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        e.setStatus("draft");
        e.setVisibility(req.visibility() == null ? "public" : req.visibility());
        e.setEditorId(AdminSupport.adminId(request));
        glossaryMapper.insert(e);
        auditService.record(request, "create", "glossary_entry", e.getId(), null);
        return ApiResponse.ok(e);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('glossary:write')")
    public ApiResponse<GlossaryEntry> update(@PathVariable Long id, @RequestBody GlossaryEntry body,
                                             HttpServletRequest request) {
        require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setEditorId(AdminSupport.adminId(request));
        glossaryMapper.updateById(body);
        auditService.record(request, "update", "glossary_entry", id, null);
        return ApiResponse.ok(glossaryMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('glossary:write')")
    @RequireRecentAuth
    public ApiResponse<GlossaryEntry> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                                HttpServletRequest request) {
        GlossaryEntry e = require(id);
        if (!req.status().equals(e.getStatus())) {
            GlossaryEntry patch = new GlossaryEntry();
            patch.setId(id);
            patch.setStatus(req.status());
            glossaryMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "glossary_entry", id, AuditService.diff(e.getStatus(), req.status()));
        }
        return ApiResponse.ok(glossaryMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('glossary:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        glossaryMapper.deleteById(id);
        auditService.record(request, "delete", "glossary_entry", id, null);
        return ApiResponse.ok();
    }

    private GlossaryEntry require(Long id) {
        GlossaryEntry e = glossaryMapper.selectById(id);
        if (e == null) {
            throw BizException.notFound("术语不存在");
        }
        return e;
    }

    private void checkSlugUnique(String slug, Long excludeId) {
        GlossaryEntry dup = glossaryMapper.selectOne(Wrappers.<GlossaryEntry>lambdaQuery()
                .eq(GlossaryEntry::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("slug 已存在");
        }
    }
}
