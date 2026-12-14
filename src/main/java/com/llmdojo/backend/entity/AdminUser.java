package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("admin_users")
public class AdminUser {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String email;
    private String passwordHash;
    private String displayName;
    /** AES-GCM 密文,空表示未开启 TOTP */
    private String totpSecret;
    /** active / suspended */
    private String status;
    private OffsetDateTime lastLoginAt;
    private OffsetDateTime createdAt;
}
