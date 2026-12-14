package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import lombok.Data;

import java.time.OffsetDateTime;
import java.util.List;

@Data
@TableName(value = "lessons", autoResultMap = true)
public class Lesson {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long moduleId;
    /** 列表联查:所属模块标题(非表字段) */
    @TableField(exist = false)
    private String moduleTitle;
    private String slug;
    private String title;
    private String blurb;
    /** ["You will be able to" 列表] */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private List<String> abilities;
    /** Sources 段落 markdown */
    private String sourcesMd;
    /** beginner / intermediate / advanced */
    private String level;
    private Integer durationMin;
    private Integer sortOrder;
    /** draft / published */
    private String status;
    /** public / member */
    private String visibility;
    private Long editorId;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
