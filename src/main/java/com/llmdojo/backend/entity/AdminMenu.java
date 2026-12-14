package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

/** group = 分组(无 url/perm_code),menu = 导航(perm_code = xxx:view),permission = 权限点(xxx:write,侧栏不显示) */
@Data
@TableName("admin_menus")
public class AdminMenu {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long parentId;
    private String path;
    private String type;
    private String title;
    private String url;
    private String icon;
    private String permCode;
    private Integer sortOrder;
    private OffsetDateTime createdAt;
}
