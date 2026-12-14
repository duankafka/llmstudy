package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("user_identities")
public class UserIdentity {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long userId;
    /** wechat / google / github */
    private String provider;
    /** unionid / google sub / github id */
    private String providerSub;
    private OffsetDateTime createdAt;
}
