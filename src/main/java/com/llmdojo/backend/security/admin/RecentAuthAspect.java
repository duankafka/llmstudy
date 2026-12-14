package com.llmdojo.backend.security.admin;

import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.AdminSession;
import jakarta.servlet.http.HttpServletRequest;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.OffsetDateTime;

/** 检查管理员最近强验证时间,超窗(默认 10 分钟)抛 428,后台 UI 弹重验框 */
@Aspect
@Component
public class RecentAuthAspect {

    private final int windowMinutes;

    public RecentAuthAspect(@Value("${llmdojo.security.recent-auth-window-minutes:10}") int windowMinutes) {
        this.windowMinutes = windowMinutes;
    }

    @Around("@annotation(com.llmdojo.backend.security.admin.RequireRecentAuth)")
    public Object check(ProceedingJoinPoint pjp) throws Throwable {
        ServletRequestAttributes attrs =
                (ServletRequestAttributes) RequestContextHolder.currentRequestAttributes();
        HttpServletRequest request = attrs.getRequest();
        AdminSession session = (AdminSession) request.getAttribute(AdminSessionFilter.ATTR_SESSION);
        if (session == null || session.getRecentAuthAt() == null
                || session.getRecentAuthAt().plusMinutes(windowMinutes).isBefore(OffsetDateTime.now())) {
            throw BizException.reauthRequired();
        }
        return pjp.proceed();
    }
}
