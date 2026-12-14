package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("interview_topics")
public class InterviewTopic {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String slug;
    private String title;
    private String description;
    /** 对应课程,40/47 有映射(1:1),NULL 为独立话题 */
    private Long lessonId;
    /** 公司页 chip/分区短名,如 "context & KV cache" */
    private String shortLabel;
    /** 公司页 intro 用短语,如 "context windows and the KV cache" */
    private String companyPhrase;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** public / member */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
