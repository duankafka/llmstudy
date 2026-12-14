package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("user_progress")
public class UserProgress {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;
    /** lesson_topic / interview_question / glossary */
    private String entityType;
    private Long entityId;
    /** not_started / in_progress / completed */
    private String status;
    private OffsetDateTime updatedAt;
}
