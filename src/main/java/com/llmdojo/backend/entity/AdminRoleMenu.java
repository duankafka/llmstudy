package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("admin_role_menus")
public class AdminRoleMenu {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long roleId;
    private Long menuId;
    private OffsetDateTime createdAt;
}
