package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("users")
public class User {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 可空:微信/GitHub(私密邮箱)用户无邮箱 */
    private String email;
    private OffsetDateTime emailVerifiedAt;
    /** 可空:纯 OAuth 用户无密码 */
    private String passwordHash;
    private String displayName;
    private String avatarUrl;
    /** active / suspended */
    private String status;
    private OffsetDateTime lastLoginAt;
    private OffsetDateTime createdAt;
    /** 软删除(GDPR) */
    private OffsetDateTime deletedAt;
}
