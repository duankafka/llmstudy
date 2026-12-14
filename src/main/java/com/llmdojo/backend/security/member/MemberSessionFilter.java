package com.llmdojo.backend.security.member;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.entity.User;
import com.llmdojo.backend.entity.UserSession;
import com.llmdojo.backend.mapper.UserMapper;
import com.llmdojo.backend.mapper.UserSessionMapper;
import com.llmdojo.backend.util.SecureToken;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.OffsetDateTime;
import java.util.List;

/** 前台会员会话过滤器:从 member_session cookie 恢复登录态,失败则匿名放行 */
@Component
@RequiredArgsConstructor
public class MemberSessionFilter extends OncePerRequestFilter {

    public static final String COOKIE_NAME = "member_session";
    public static final String ATTR_USER = "memberUser";
    public static final String ATTR_SESSION = "memberSession";

    private final UserSessionMapper userSessionMapper;
    private final UserMapper userMapper;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String token = readCookie(request);
        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserSession session = userSessionMapper.selectOne(Wrappers.<UserSession>lambdaQuery()
                    .eq(UserSession::getTokenHash, SecureToken.sha256(token)));
            if (session != null && session.getExpiresAt().isAfter(OffsetDateTime.now())) {
                User user = userMapper.selectById(session.getUserId());
                if (user != null && "active".equals(user.getStatus()) && user.getDeletedAt() == null) {
                    UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                            user, null, List.of(new SimpleGrantedAuthority("ROLE_MEMBER")));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                    request.setAttribute(ATTR_USER, user);
                    request.setAttribute(ATTR_SESSION, session);
                }
            }
        }
        chain.doFilter(request, response);
    }

    private String readCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
