package com.llmdojo.backend.service.member;

import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.User;
import com.llmdojo.backend.security.member.MemberSessionFilter;
import jakarta.servlet.http.HttpServletRequest;

/** 前台内容访问控制:member 内容需登录 */
public final class MemberAccess {

    private MemberAccess() {
    }

    public static User requireUser(HttpServletRequest request) {
        User user = (User) request.getAttribute(MemberSessionFilter.ATTR_USER);
        if (user == null) {
            throw BizException.unauthorized("请登录后查看");
        }
        return user;
    }

    public static void requireIfMember(String visibility, HttpServletRequest request) {
        if ("member".equals(visibility)) {
            requireUser(request);
        }
    }
}
