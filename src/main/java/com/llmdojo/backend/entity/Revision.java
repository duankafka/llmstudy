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
@TableName(value = "revisions", autoResultMap = true)
public class Revision {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** lesson_topic / interview_question / glossary ... */
    private String entityType;
    private Long entityId;
    private String bodyMd;
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode metaJson;
    private Long editorId;
    private OffsetDateTime createdAt;
}
