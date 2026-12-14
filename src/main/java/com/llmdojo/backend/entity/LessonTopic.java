package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("lesson_topics")
public class LessonTopic {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long lessonId;
    /** 列表联查:所属课程标题(非表字段) */
    @TableField(exist = false)
    private String lessonTitle;
    private String slug;
    private String title;
    /** 正文;原站抓取缺失,后台补录 */
    private String bodyMd;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** public / member(默认 member:原站课程正文需登录) */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
