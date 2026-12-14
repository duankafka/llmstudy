package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.GlossaryEntry;
import com.llmdojo.backend.entity.InterviewQuestion;
import com.llmdojo.backend.entity.LessonTopic;
import com.llmdojo.backend.entity.User;
import com.llmdojo.backend.entity.UserIdentity;
import com.llmdojo.backend.entity.UserProgress;
import com.llmdojo.backend.entity.UserSession;
import com.llmdojo.backend.mapper.GlossaryEntryMapper;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
import com.llmdojo.backend.mapper.UserIdentityMapper;
import com.llmdojo.backend.mapper.UserMapper;
import com.llmdojo.backend.mapper.UserProgressMapper;
import com.llmdojo.backend.mapper.UserSessionMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** 前台会员管理:查看 member:view,写操作 member:write。与后台管理员体系(admin-users)完全独立 */
@RestController
@RequestMapping("/api/admin/members")
@RequiredArgsConstructor
public class AdminMemberController {

    private static final Map<String, String> PROVIDER_LABELS = Map.of(
            "wechat", "微信", "google", "Google", "github", "GitHub");
    private static final int DETAIL_LIMIT = 50;

    public record MemberRow(Long id, String email, String displayName, List<String> authMethods,
                            String status, long startedCount, long completedCount, long activeSessions,
                            OffsetDateTime lastLoginAt, OffsetDateTime createdAt) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "active|suspended") String status) {
    }

    public record IdentityView(Long id, String provider, String providerLabel, String providerSub,
                               OffsetDateTime createdAt) {
    }

    public record ProgressSummary(String entityType, long started, long completed) {
    }

    public record ProgressView(String entityType, String title, String status, OffsetDateTime updatedAt) {
    }

    public record SessionView(Long id, String ip, String userAgent, OffsetDateTime createdAt,
                              OffsetDateTime expiresAt) {
    }

    public record MemberDetail(Long id, String email, Boolean emailVerified, String displayName,
                               String avatarUrl, List<String> authMethods, String status,
                               OffsetDateTime lastLoginAt, OffsetDateTime createdAt,
                               List<IdentityView> identities, List<ProgressSummary> progressSummary,
                               List<ProgressView> recentProgress, List<SessionView> sessions) {
    }

    private final UserMapper userMapper;
    private final UserIdentityMapper identityMapper;
    private final UserProgressMapper progressMapper;
    private final UserSessionMapper sessionMapper;
    private final LessonTopicMapper lessonTopicMapper;
    private final InterviewQuestionMapper interviewQuestionMapper;
    private final GlossaryEntryMapper glossaryEntryMapper;
    private final AuditService auditService;

    @GetMapping
    @PreAuthorize("hasAuthority('member:view')")
    public ApiResponse<IPage<MemberRow>> list(@RequestParam(defaultValue = "1") long page,
                                              @RequestParam(defaultValue = "20") long size,
                                              @RequestParam(required = false) String keyword,
                                              @RequestParam(required = false) String status) {
        IPage<User> result = userMapper.selectPage(new Page<>(page, size),
                Wrappers.<User>lambdaQuery()
                        .isNull(User::getDeletedAt)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(User::getEmail, keyword)
                                .or().like(User::getDisplayName, keyword))
                        .eq(StringUtils.hasText(status), User::getStatus, status)
                        .orderByDesc(User::getId));
        List<User> users = result.getRecords();
        Set<Long> ids = users.stream().map(User::getId).collect(Collectors.toSet());

        Map<Long, List<String>> providersByUser = new LinkedHashMap<>();
        if (!ids.isEmpty()) {
            identityMapper.selectList(Wrappers.<UserIdentity>lambdaQuery()
                            .in(UserIdentity::getUserId, ids)
                            .orderByAsc(UserIdentity::getId))
                    .forEach(i -> providersByUser
                            .computeIfAbsent(i.getUserId(), k -> new ArrayList<>())
                            .add(i.getProvider()));
        }
        Map<Long, long[]> progressByUser = groupCounts(ids);
        Map<Long, Long> sessionsByUser = sessionCounts(ids);

        return ApiResponse.ok(result.convert(u -> {
            LinkedHashSet<String> methods = new LinkedHashSet<>();
            if (u.getPasswordHash() != null) {
                methods.add("密码");
            }
            providersByUser.getOrDefault(u.getId(), List.of())
                    .forEach(p -> methods.add(PROVIDER_LABELS.getOrDefault(p, p)));
            long[] pc = progressByUser.getOrDefault(u.getId(), new long[]{0, 0});
            return new MemberRow(u.getId(), u.getEmail(), u.getDisplayName(),
                    List.copyOf(methods), u.getStatus(), pc[0], pc[1],
                    sessionsByUser.getOrDefault(u.getId(), 0L),
                    u.getLastLoginAt(), u.getCreatedAt());
        }));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('member:view')")
    public ApiResponse<MemberDetail> detail(@PathVariable Long id) {
        User u = require(id);
        List<UserIdentity> identities = identityMapper.selectList(
                Wrappers.<UserIdentity>lambdaQuery()
                        .eq(UserIdentity::getUserId, id)
                        .orderByAsc(UserIdentity::getId));
        List<UserProgress> all = progressMapper.selectList(
                Wrappers.<UserProgress>lambdaQuery()
                        .eq(UserProgress::getUserId, id)
                        .in(UserProgress::getStatus, "in_progress", "completed")
                        .orderByDesc(UserProgress::getUpdatedAt));

        Map<String, long[]> summary = new LinkedHashMap<>();
        for (UserProgress p : all) {
            long[] c = summary.computeIfAbsent(p.getEntityType(), k -> new long[]{0, 0});
            c[0]++;
            if ("completed".equals(p.getStatus())) {
                c[1]++;
            }
        }
        List<ProgressSummary> summaryView = summary.entrySet().stream()
                .map(e -> new ProgressSummary(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        Map<String, String> titles = batchTitles(all);
        List<ProgressView> recent = all.stream()
                .limit(20)
                .map(p -> new ProgressView(p.getEntityType(), titles.get(p.getEntityType() + ":" + p.getEntityId()),
                        p.getStatus(), p.getUpdatedAt()))
                .toList();

        List<SessionView> sessions = sessionMapper.selectList(
                        Wrappers.<UserSession>lambdaQuery()
                                .eq(UserSession::getUserId, id)
                                .orderByDesc(UserSession::getCreatedAt)
                                .last("LIMIT " + DETAIL_LIMIT))
                .stream()
                .map(s -> new SessionView(s.getId(), s.getIp(), s.getUserAgent(),
                        s.getCreatedAt(), s.getExpiresAt()))
                .toList();

        LinkedHashSet<String> methods = new LinkedHashSet<>();
        if (u.getPasswordHash() != null) {
            methods.add("密码");
        }
        identities.forEach(i -> methods.add(PROVIDER_LABELS.getOrDefault(i.getProvider(), i.getProvider())));

        return ApiResponse.ok(new MemberDetail(u.getId(), u.getEmail(),
                u.getEmailVerifiedAt() != null, u.getDisplayName(), u.getAvatarUrl(),
                List.copyOf(methods), u.getStatus(), u.getLastLoginAt(), u.getCreatedAt(),
                identities.stream()
                        .map(i -> new IdentityView(i.getId(), i.getProvider(),
                                PROVIDER_LABELS.getOrDefault(i.getProvider(), i.getProvider()),
                                i.getProviderSub(), i.getCreatedAt()))
                        .toList(),
                summaryView, recent, sessions));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('member:write')")
    @RequireRecentAuth
    public ApiResponse<Void> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                       HttpServletRequest request) {
        User u = require(id);
        auditService.record(request, "suspended".equals(req.status()) ? "suspend" : "activate",
                "member", id, AuditService.diff(u.getStatus(), req.status()));
        u.setStatus(req.status());
        userMapper.updateById(u);
        if ("suspended".equals(req.status())) {
            deleteSessions(id);
        }
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('member:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        User u = require(id);
        u.setDeletedAt(OffsetDateTime.now());
        userMapper.updateById(u);
        deleteSessions(id);
        auditService.record(request, "delete", "member", id, null);
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}/sessions")
    @PreAuthorize("hasAuthority('member:write')")
    @RequireRecentAuth
    public ApiResponse<Void> revokeSessions(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        deleteSessions(id);
        auditService.record(request, "revoke_sessions", "member", id, null);
        return ApiResponse.ok();
    }

    private void deleteSessions(Long userId) {
        sessionMapper.delete(Wrappers.<UserSession>lambdaQuery()
                .eq(UserSession::getUserId, userId));
    }

    /** 每个用户的学习进度 [已开始, 已完成](仅 in_progress/completed 行) */
    private Map<Long, long[]> groupCounts(Set<Long> ids) {
        Map<Long, long[]> map = new LinkedHashMap<>();
        if (ids.isEmpty()) {
            return map;
        }
        progressMapper.selectMaps(Wrappers.<UserProgress>query()
                        .select("user_id", "count(*) AS cnt",
                                "sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS done")
                        .in("user_id", ids)
                        .in("status", "in_progress", "completed")
                        .groupBy("user_id"))
                .forEach(r -> map.put(num(r.get("user_id")),
                        new long[]{num(r.get("cnt")), num(r.get("done"))}));
        return map;
    }

    /** 每个用户的活跃会话数(未过期) */
    private Map<Long, Long> sessionCounts(Set<Long> ids) {
        Map<Long, Long> map = new LinkedHashMap<>();
        if (ids.isEmpty()) {
            return map;
        }
        sessionMapper.selectMaps(Wrappers.<UserSession>query()
                        .select("user_id", "count(*) AS cnt")
                        .in("user_id", ids)
                        .gt("expires_at", OffsetDateTime.now())
                        .groupBy("user_id"))
                .forEach(r -> map.put(num(r.get("user_id")), num(r.get("cnt"))));
        return map;
    }

    /** 联查进度条目标题:课程主题/面试题/术语 */
    private Map<String, String> batchTitles(List<UserProgress> rows) {
        Map<String, List<Long>> byType = rows.stream()
                .collect(Collectors.groupingBy(UserProgress::getEntityType,
                        Collectors.mapping(UserProgress::getEntityId, Collectors.toList())));
        Map<String, String> titles = new LinkedHashMap<>();
        byType.forEach((type, entityIds) -> {
            Map<Long, String> m = switch (type) {
                case "lesson_topic" -> lessonTopicMapper.selectBatchIds(entityIds).stream()
                        .collect(Collectors.toMap(LessonTopic::getId, LessonTopic::getTitle, (a, b) -> a));
                case "interview_question" -> interviewQuestionMapper.selectBatchIds(entityIds).stream()
                        .collect(Collectors.toMap(InterviewQuestion::getId, InterviewQuestion::getTitle, (a, b) -> a));
                case "glossary" -> glossaryEntryMapper.selectBatchIds(entityIds).stream()
                        .collect(Collectors.toMap(GlossaryEntry::getId, GlossaryEntry::getTerm, (a, b) -> a));
                default -> Map.<Long, String>of();
            };
            m.forEach((eid, title) -> titles.put(type + ":" + eid, title));
        });
        return titles;
    }

    private static long num(Object v) {
        return v == null ? 0 : ((Number) v).longValue();
    }

    private User require(Long id) {
        User u = userMapper.selectOne(Wrappers.<User>lambdaQuery()
                .eq(User::getId, id)
                .isNull(User::getDeletedAt));
        if (u == null) {
            throw BizException.notFound("会员不存在");
        }
        return u;
    }
}
