package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("admin_roles")
public class AdminRole {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String code;
    private String name;
    private Boolean isBuiltin;
    private String remark;
    private OffsetDateTime createdAt;
}
