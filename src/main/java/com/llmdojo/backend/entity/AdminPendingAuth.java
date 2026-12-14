package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("admin_pending_auth")
public class AdminPendingAuth {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long adminUserId;
    /** SHA-256(临时令牌) */
    private String tokenHash;
    /** login / totp_setup */
    private String kind;
    /** totp_setup:待确认 TOTP 密钥的 AES-GCM 密文 */
    private String secretCipher;
    private OffsetDateTime expiresAt;
    private OffsetDateTime createdAt;
}
