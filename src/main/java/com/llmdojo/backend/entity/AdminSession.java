package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("admin_sessions")
public class AdminSession {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long adminUserId;
    /** SHA-256(cookie token) */
    private String tokenHash;
    /** 固定 1 天,不顺延 */
    private OffsetDateTime expiresAt;
    /** 最近一次强验证(密码/TOTP)时间 */
    private OffsetDateTime recentAuthAt;
    private String ip;
    private String userAgent;
    private OffsetDateTime createdAt;
}
