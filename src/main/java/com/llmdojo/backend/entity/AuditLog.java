package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName(value = "audit_log", autoResultMap = true)
public class AuditLog {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long adminUserId;
    /** create / update / publish / unpublish / delete / login / reauthenticate */
    private String action;
    private String entityType;
    private Long entityId;
    /** 变更前后差异 */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode diff;
    private String ip;
    private OffsetDateTime createdAt;
}
