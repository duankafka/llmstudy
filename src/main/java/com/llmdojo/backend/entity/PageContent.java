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
@TableName(value = "pages", autoResultMap = true)
public class PageContent {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** index / curriculum / playground / gpt2 / sign-in / account / progress / 404 */
    private String slug;
    private String title;
    private String bodyMd;
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode metaJson;
    /** draft / published */
    private String status;
    /** public / member */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
