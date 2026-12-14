package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.entity.AuditLog;
import com.llmdojo.backend.mapper.AuditLogMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 审计日志查询:audit-log:view */
@RestController
@RequestMapping("/api/admin/audit-logs")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('audit-log:view')")
public class AdminAuditLogController {

    private final AuditLogMapper auditLogMapper;

    @GetMapping
    public ApiResponse<Page<AuditLog>> list(@RequestParam(defaultValue = "1") long page,
                                            @RequestParam(defaultValue = "20") long size,
                                            @RequestParam(required = false) String entityType,
                                            @RequestParam(required = false) String action,
                                            @RequestParam(required = false) Long adminUserId) {
        return ApiResponse.ok(auditLogMapper.selectPage(new Page<>(page, size),
                Wrappers.<AuditLog>lambdaQuery()
                        .eq(StringUtils.hasText(entityType), AuditLog::getEntityType, entityType)
                        .eq(StringUtils.hasText(action), AuditLog::getAction, action)
                        .eq(adminUserId != null, AuditLog::getAdminUserId, adminUserId)
                        .orderByDesc(AuditLog::getId)));
    }
}
