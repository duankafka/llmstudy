package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.OffsetDateTime;

@Data
@TableName("assets")
public class Asset {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 原始文件名 */
    private String filename;
    /** 磁盘路径 storage/{sha256前2}/{sha256}.{ext} */
    private String storagePath;
    /** 对外路径,如 /logos/adobe.svg */
    private String urlPath;
    private String mime;
    private Long size;
    private String sha256;
    /** font / image / logo / icon / other */
    private String kind;
    private Integer width;
    private Integer height;
    private String alt;
    private Long uploadedBy;
    private OffsetDateTime createdAt;
}
