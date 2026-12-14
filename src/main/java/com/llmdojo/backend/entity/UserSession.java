package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("user_sessions")
public class UserSession {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;
    /** SHA-256(cookie token) */
    private String tokenHash;
    /** 15 天,活跃访问可顺延 */
    private OffsetDateTime expiresAt;
    private String ip;
    private String userAgent;
    private OffsetDateTime createdAt;
}
