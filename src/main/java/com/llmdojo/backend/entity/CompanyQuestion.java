package com.llmdojo.backend.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

@Data
@TableName("company_questions")
public class CompanyQuestion {

    @TableId(type = IdType.AUTO)
    private Long id;

    private Long companyId;

    private Long questionId;

    private Integer sortOrder;
}
