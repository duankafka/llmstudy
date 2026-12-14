package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("admin_user_roles")
public class AdminUserRole {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long adminUserId;
    private Long roleId;
    private OffsetDateTime createdAt;
}
