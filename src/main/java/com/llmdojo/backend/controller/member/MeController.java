package com.llmdojo.backend.controller.member;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.User;
import com.llmdojo.backend.entity.UserProgress;
import com.llmdojo.backend.mapper.GlossaryEntryMapper;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
import com.llmdojo.backend.mapper.UserProgressMapper;
import com.llmdojo.backend.service.member.MemberAccess;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;

/** 前台个人中心:当前用户、学习进度 */
@RestController
@RequestMapping("/api/me")
@RequiredArgsConstructor
public class MeController {

    public record MeView(Long id, String email, String displayName, String avatarUrl) {
    }

    public record ProgressRequest(@NotBlank @Pattern(regexp = "lesson_topic|interview_question|glossary") String entityType,
                                  @NotNull Long entityId,
                                  @NotBlank @Pattern(regexp = "not_started|in_progress|completed") String status) {
    }

    private final UserProgressMapper progressMapper;
    private final LessonTopicMapper lessonTopicMapper;
    private final InterviewQuestionMapper questionMapper;
    private final GlossaryEntryMapper glossaryMapper;

    @GetMapping
    public ApiResponse<MeView> me(HttpServletRequest request) {
        User user = MemberAccess.requireUser(request);
        return ApiResponse.ok(new MeView(user.getId(), user.getEmail(), user.getDisplayName(),
                user.getAvatarUrl()));
    }

    @GetMapping("/progress")
    public ApiResponse<List<UserProgress>> progress(HttpServletRequest request) {
        User user = MemberAccess.requireUser(request);
        return ApiResponse.ok(progressMapper.selectList(Wrappers.<UserProgress>lambdaQuery()
                .eq(UserProgress::getUserId, user.getId())
                .orderByDesc(UserProgress::getUpdatedAt)));
    }

    @PutMapping("/progress")
    public ApiResponse<Void> saveProgress(@Valid @RequestBody ProgressRequest req, HttpServletRequest request) {
        User user = MemberAccess.requireUser(request);
        requireEntity(req.entityType(), req.entityId());
        UserProgress existing = progressMapper.selectOne(Wrappers.<UserProgress>lambdaQuery()
                .eq(UserProgress::getUserId, user.getId())
                .eq(UserProgress::getEntityType, req.entityType())
                .eq(UserProgress::getEntityId, req.entityId()));
        if (existing != null) {
            existing.setStatus(req.status());
            existing.setUpdatedAt(OffsetDateTime.now());
            progressMapper.updateById(existing);
        } else {
            UserProgress p = new UserProgress();
            p.setUserId(user.getId());
            p.setEntityType(req.entityType());
            p.setEntityId(req.entityId());
            p.setStatus(req.status());
            p.setUpdatedAt(OffsetDateTime.now());
            progressMapper.insert(p);
        }
        return ApiResponse.ok();
    }

    private void requireEntity(String type, Long id) {
        boolean ok = switch (type) {
            case "lesson_topic" -> lessonTopicMapper.selectById(id) != null;
            case "interview_question" -> questionMapper.selectById(id) != null;
            case "glossary" -> glossaryMapper.selectById(id) != null;
            default -> false;
        };
        if (!ok) {
            throw BizException.badRequest("内容不存在");
        }
    }
}
