package com.llmdojo.backend.security.admin;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** 标记敏感操作(发布/删除/管理管理员等),要求最近 10 分钟内完成过强验证 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface RequireRecentAuth {
}
