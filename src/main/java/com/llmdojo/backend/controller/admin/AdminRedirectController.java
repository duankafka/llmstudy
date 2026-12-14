package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.RedirectRule;
import com.llmdojo.backend.mapper.RedirectRuleMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.Set;

/** 重定向规则管理(301/302/307/308) */
@RestController
@RequestMapping("/api/admin/redirects")
@RequiredArgsConstructor
public class AdminRedirectController {

    private static final Set<Integer> STATUS_CODES = Set.of(301, 302, 307, 308);

    public record RedirectRequest(@NotBlank String path, @NotBlank String target, Integer statusCode) {
    }

    private final RedirectRuleMapper redirectMapper;
    private final AuditService auditService;

    @PreAuthorize("hasAuthority('redirect:view')")
    @GetMapping
    public ApiResponse<Page<RedirectRule>> list(@RequestParam(defaultValue = "1") long page,
                                                @RequestParam(defaultValue = "20") long size,
                                                @RequestParam(required = false) String keyword) {
        return ApiResponse.ok(redirectMapper.selectPage(new Page<>(page, size),
                Wrappers.<RedirectRule>lambdaQuery()
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(RedirectRule::getPath, keyword)
                                .or().like(RedirectRule::getTarget, keyword))
                        .orderByAsc(RedirectRule::getPath)));
    }

    @PreAuthorize("hasAuthority('redirect:view')")
    @GetMapping("/{id}")
    public ApiResponse<RedirectRule> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('redirect:write')")
    public ApiResponse<RedirectRule> create(@Valid @RequestBody RedirectRequest req, HttpServletRequest request) {
        String path = normalizePath(req.path());
        checkPathUnique(path, null);
        RedirectRule r = new RedirectRule();
        r.setPath(path);
        r.setTarget(req.target().trim());
        r.setStatusCode(validStatus(req.statusCode()));
        redirectMapper.insert(r);
        auditService.record(request, "create", "redirect", r.getId(), null);
        return ApiResponse.ok(r);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('redirect:write')")
    public ApiResponse<RedirectRule> update(@PathVariable Long id, @RequestBody RedirectRule body,
                                            HttpServletRequest request) {
        require(id);
        if (StringUtils.hasText(body.getPath())) {
            checkPathUnique(normalizePath(body.getPath()), id);
            body.setPath(normalizePath(body.getPath()));
        }
        if (body.getStatusCode() != null) {
            body.setStatusCode(validStatus(body.getStatusCode()));
        }
        body.setId(id);
        body.setUpdatedAt(OffsetDateTime.now());
        redirectMapper.updateById(body);
        auditService.record(request, "update", "redirect", id, null);
        return ApiResponse.ok(redirectMapper.selectById(id));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('redirect:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        redirectMapper.deleteById(id);
        auditService.record(request, "delete", "redirect", id, null);
        return ApiResponse.ok();
    }

    private RedirectRule require(Long id) {
        RedirectRule r = redirectMapper.selectById(id);
        if (r == null) {
            throw BizException.notFound("规则不存在");
        }
        return r;
    }

    private String normalizePath(String path) {
        String p = path.trim();
        if (!p.startsWith("/")) {
            throw BizException.badRequest("源路径必须以 / 开头");
        }
        return p;
    }

    private int validStatus(Integer code) {
        int c = code == null ? 301 : code;
        if (!STATUS_CODES.contains(c)) {
            throw BizException.badRequest("状态码只支持 301/302/307/308");
        }
        return c;
    }

    private void checkPathUnique(String path, Long excludeId) {
        RedirectRule dup = redirectMapper.selectOne(Wrappers.<RedirectRule>lambdaQuery()
                .eq(RedirectRule::getPath, path));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("源路径已存在");
        }
    }
}
