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
@TableName(value = "interview_questions", autoResultMap = true)
public class InterviewQuestion {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String slug;
    /** 题目原文 */
    private String title;
    private String blurb;
    /** Model answer */
    private String bodyMd;
    private Long topicId;
    /** junior / mid-level / senior */
    private String level;
    /** asked-by-candidates / github / 公司名 */
    private String source;
    /** {collected_on, updated_at} */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode metaJson;
    /** [{"kind":"interview_question","slug":"..."}] */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private JsonNode related;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** public / member */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
