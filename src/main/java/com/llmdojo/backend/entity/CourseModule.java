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
@TableName(value = "modules", autoResultMap = true)
public class CourseModule {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String slug;
    private String title;
    private String description;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** {lesson_count, topic_count, duration_min} 发布时缓存 */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode metaJson;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
