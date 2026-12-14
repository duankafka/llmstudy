package com.llmdojo.backend.service.admin;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.llmdojo.backend.entity.AdminUser;
import com.llmdojo.backend.entity.AuditLog;
import com.llmdojo.backend.mapper.AuditLogMapper;
import com.llmdojo.backend.security.admin.AdminSessionFilter;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** 后台操作审计:所有写操作留痕 */
@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogMapper auditLogMapper;

    public void record(HttpServletRequest request, String action, String entityType, Long entityId, JsonNode diff) {
        AdminUser admin = (AdminUser) request.getAttribute(AdminSessionFilter.ATTR_ADMIN);
        recordDirect(admin.getId(), request.getRemoteAddr(), action, entityType, entityId, diff);
    }

    /** 登录等无 request 属性场景:直接指定操作者 */
    public void recordDirect(Long adminUserId, String ip, String action, String entityType, Long entityId,
                             JsonNode diff) {
        AuditLog log = new AuditLog();
        log.setAdminUserId(adminUserId);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDiff(diff);
        log.setIp(ip);
        auditLogMapper.insert(log);
    }

    public static JsonNode diff(String from, String to) {
        return JsonNodeFactory.instance.objectNode().put("from", from).put("to", to);
    }
}
