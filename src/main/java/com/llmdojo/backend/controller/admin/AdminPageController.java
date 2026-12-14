package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.PageContent;
import com.llmdojo.backend.mapper.PageContentMapper;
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

/** 静态页面管理(index / curriculum / playground / gpt2 / sign-in / account / progress / 404) */
@RestController
@RequestMapping("/api/admin/pages")
@RequiredArgsConstructor
public class AdminPageController {

    public record PageRequest(@NotBlank String slug, @NotBlank String title, String bodyMd,
                              @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    private final PageContentMapper pageMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('page:view')")
    @GetMapping
    public ApiResponse<Page<PageContent>> list(@RequestParam(defaultValue = "1") long page,
                                               @RequestParam(defaultValue = "20") long size,
                                               @RequestParam(required = false) String keyword,
                                               @RequestParam(required = false) String status) {
        return ApiResponse.ok(pageMapper.selectPage(new Page<>(page, size),
                Wrappers.<PageContent>lambdaQuery()
                        .eq(StringUtils.hasText(status), PageContent::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(PageContent::getTitle, keyword)
                                .or().like(PageContent::getSlug, keyword))
                        .orderByAsc(PageContent::getSlug)));
    }

    @PreAuthorize("hasAuthority('page:view')")
    @GetMapping("/{id}")
    public ApiResponse<PageContent> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('page:write')")
    public ApiResponse<PageContent> create(@Valid @RequestBody PageRequest req, HttpServletRequest request) {
        checkSlugUnique(req.slug().trim(), null);
        PageContent p = new PageContent();
        p.setSlug(req.slug().trim());
        p.setTitle(req.title().trim());
        p.setBodyMd(req.bodyMd());
        p.setStatus("draft");
        p.setVisibility(req.visibility() == null ? "public" : req.visibility());
        p.setEditorId(AdminSupport.adminId(request));
        pageMapper.insert(p);
        auditService.record(request, "create", "page", p.getId(), null);
        return ApiResponse.ok(p);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('page:write')")
    public ApiResponse<PageContent> update(@PathVariable Long id, @RequestBody PageContent body,
                                           HttpServletRequest request) {
        require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        body.setEditorId(AdminSupport.adminId(request));
        pageMapper.updateById(body);
        auditService.record(request, "update", "page", id, null);
        return ApiResponse.ok(pageMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('page:write')")
    @RequireRecentAuth
    public ApiResponse<PageContent> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                              HttpServletRequest request) {
        PageContent p = require(id);
        if (!req.status().equals(p.getStatus())) {
            PageContent patch = new PageContent();
            patch.setId(id);
            patch.setStatus(req.status());
            pageMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "page", id, AuditService.diff(p.getStatus(), req.status()));
        }
        return ApiResponse.ok(pageMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('page:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        pageMapper.deleteById(id);
        auditService.record(request, "delete", "page", id, null);
        return ApiResponse.ok();
    }

    private PageContent require(Long id) {
        PageContent p = pageMapper.selectById(id);
        if (p == null) {
            throw BizException.notFound("页面不存在");
        }
        return p;
    }

    private void checkSlugUnique(String slug, Long excludeId) {
        PageContent dup = pageMapper.selectOne(Wrappers.<PageContent>lambdaQuery()
                .eq(PageContent::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("slug 已存在");
        }
    }
}
