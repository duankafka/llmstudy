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
@TableName(value = "interview_companies", autoResultMap = true)
public class InterviewCompany {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String slug;
    private String name;
    private String description;
    private Long logoAssetId;
    /** {question_count, levels} */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode metaJson;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** public / member */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
