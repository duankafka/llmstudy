package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.core.toolkit.support.SFunction;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.entity.AuditLog;
import com.llmdojo.backend.entity.CourseModule;
import com.llmdojo.backend.entity.GlossaryEntry;
import com.llmdojo.backend.entity.InterviewCompany;
import com.llmdojo.backend.entity.InterviewQuestion;
import com.llmdojo.backend.entity.InterviewTopic;
import com.llmdojo.backend.entity.Lesson;
import com.llmdojo.backend.entity.LessonTopic;
import com.llmdojo.backend.entity.PageContent;
import com.llmdojo.backend.mapper.AdminUserMapper;
import com.llmdojo.backend.mapper.AssetMapper;
import com.llmdojo.backend.mapper.AuditLogMapper;
import com.llmdojo.backend.mapper.CourseModuleMapper;
import com.llmdojo.backend.mapper.GlossaryEntryMapper;
import com.llmdojo.backend.mapper.InterviewCompanyMapper;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.mapper.InterviewTopicMapper;
import com.llmdojo.backend.mapper.LessonMapper;
import com.llmdojo.backend.mapper.LessonTopicMapper;
import com.llmdojo.backend.mapper.PageContentMapper;
import com.llmdojo.backend.mapper.RedirectRuleMapper;
import com.llmdojo.backend.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;
import java.util.List;

/** 仪表盘统计:各内容实体数量 + 最近审计活动 */
@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminStatsController {

    private final CourseModuleMapper moduleMapper;
    private final LessonMapper lessonMapper;
    private final LessonTopicMapper lessonTopicMapper;
    private final InterviewTopicMapper interviewTopicMapper;
    private final InterviewQuestionMapper interviewQuestionMapper;
    private final InterviewCompanyMapper interviewCompanyMapper;
    private final GlossaryEntryMapper glossaryMapper;
    private final PageContentMapper pageMapper;
    private final RedirectRuleMapper redirectMapper;
    private final AssetMapper assetMapper;
    private final UserMapper userMapper;
    private final AdminUserMapper adminUserMapper;
    private final AuditLogMapper auditLogMapper;

    public record EntityStat(long total, long published) {
    }

    public record RecentActivity(long id, String action, String entityType, Long entityId,
                                 String ip, OffsetDateTime createdAt) {
    }

    public record Stats(long memberUsers, long adminUsers, EntityStat modules, EntityStat lessons,
                        EntityStat lessonTopics, EntityStat interviewTopics, EntityStat interviewQuestions,
                        EntityStat interviewCompanies, EntityStat glossaryEntries, EntityStat pages,
                        long redirects, long assets, List<RecentActivity> recentActivities) {
    }

    @GetMapping
    public ApiResponse<Stats> stats() {
        List<AuditLog> recent = auditLogMapper.selectPage(
                new Page<>(1, 8),
                Wrappers.<AuditLog>lambdaQuery().orderByDesc(AuditLog::getId)).getRecords();
        return ApiResponse.ok(new Stats(
                userMapper.selectCount(null),
                adminUserMapper.selectCount(null),
                stat(moduleMapper, CourseModule::getStatus),
                stat(lessonMapper, Lesson::getStatus),
                stat(lessonTopicMapper, LessonTopic::getStatus),
                stat(interviewTopicMapper, InterviewTopic::getStatus),
                stat(interviewQuestionMapper, InterviewQuestion::getStatus),
                stat(interviewCompanyMapper, InterviewCompany::getStatus),
                stat(glossaryMapper, GlossaryEntry::getStatus),
                stat(pageMapper, PageContent::getStatus),
                redirectMapper.selectCount(null),
                assetMapper.selectCount(null),
                recent.stream().map(l -> new RecentActivity(l.getId(), l.getAction(),
                        l.getEntityType(), l.getEntityId(), l.getIp(), l.getCreatedAt())).toList()));
    }

    private <T> EntityStat stat(BaseMapper<T> mapper, SFunction<T, ?> statusGetter) {
        long total = mapper.selectCount(null);
        long published = mapper.selectCount(
                Wrappers.<T>lambdaQuery().eq(statusGetter, "published"));
        return new EntityStat(total, published);
    }
}
