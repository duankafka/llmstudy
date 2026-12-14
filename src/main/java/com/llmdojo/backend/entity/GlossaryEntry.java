package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.Data;

import java.time.OffsetDateTime;
import java.util.List;

@Data
@TableName(value = "glossary_entries", autoResultMap = true)
public class GlossaryEntry {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String slug;
    private String term;
    private String blurb;
    private String bodyMd;
    /** ["inference", "latency"] */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private List<String> tags;
    /** [{"kind":"glossary","slug":"..."}] */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode related;
    /** {"module":"...","lesson":"...","topic":"..."} */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode taughtAt;
    /** ["question-slug-1", ...] */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private List<String> questionSlugs;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** public / member */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
