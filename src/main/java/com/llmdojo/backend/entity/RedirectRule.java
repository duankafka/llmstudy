package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.OffsetDateTime;
import lombok.Data;

@Data
@TableName("redirects")
public class RedirectRule {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 源路径,如 /progress */
    private String path;
    private String target;
    private Integer statusCode;
    private OffsetDateTime updatedAt;
    private OffsetDateTime createdAt;
}
