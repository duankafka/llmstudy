package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("recovery_codes")
public class RecoveryCode {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long adminUserId;
    /** TOTP 恢复码的 SHA-256 */
    private String codeHash;
    private OffsetDateTime usedAt;
    private OffsetDateTime createdAt;
}
