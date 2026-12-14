package com.llmdojo.backend.service.admin;

import com.llmdojo.backend.entity.AdminUser;
import com.llmdojo.backend.security.admin.AdminSessionFilter;
import jakarta.servlet.http.HttpServletRequest;

/** 从请求属性取当前管理员(管理端点均已通过 AdminSessionFilter 认证) */
public final class AdminSupport {

    private AdminSupport() {
    }

    public static AdminUser current(HttpServletRequest request) {
        return (AdminUser) request.getAttribute(AdminSessionFilter.ATTR_ADMIN);
    }

    public static Long adminId(HttpServletRequest request) {
        return current(request).getId();
    }
}
