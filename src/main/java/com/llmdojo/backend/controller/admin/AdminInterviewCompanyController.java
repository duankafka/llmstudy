package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.CompanyQuestion;
import com.llmdojo.backend.entity.InterviewCompany;
import com.llmdojo.backend.entity.InterviewQuestion;
import com.llmdojo.backend.mapper.CompanyQuestionMapper;
import com.llmdojo.backend.mapper.InterviewCompanyMapper;
import com.llmdojo.backend.mapper.InterviewQuestionMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AdminSupport;
import com.llmdojo.backend.service.admin.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** 面试公司管理:发布时缓存题目统计;题目关联整体替换 */
@RestController
@RequestMapping("/api/admin/companies")
@RequiredArgsConstructor
public class AdminInterviewCompanyController {

    public record CompanyRequest(@NotBlank String slug, @NotBlank String name, String description,
                                 Long logoAssetId, Integer sortOrder, JsonNode metaJson,
                                 @Pattern(regexp = "public|member") String visibility) {
    }

    public record StatusRequest(@NotBlank @Pattern(regexp = "draft|published") String status) {
    }

    public record QuestionsRequest(@NotNull List<Long> questionIds) {
    }

    public record QuestionRef(Long id, String title) {
    }

    private final InterviewCompanyMapper companyMapper;
    private final CompanyQuestionMapper companyQuestionMapper;
    private final InterviewQuestionMapper questionMapper;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    @PreAuthorize("hasAuthority('company:view')")
    @GetMapping
    public ApiResponse<Page<InterviewCompany>> list(@RequestParam(defaultValue = "1") long page,
                                                    @RequestParam(defaultValue = "20") long size,
                                                    @RequestParam(required = false) String keyword,
                                                    @RequestParam(required = false) String status) {
        return ApiResponse.ok(companyMapper.selectPage(new Page<>(page, size),
                Wrappers.<InterviewCompany>lambdaQuery()
                        .eq(StringUtils.hasText(status), InterviewCompany::getStatus, status)
                        .and(StringUtils.hasText(keyword), w -> w
                                .like(InterviewCompany::getName, keyword)
                                .or().like(InterviewCompany::getSlug, keyword))
                        .orderByAsc(InterviewCompany::getSortOrder).orderByAsc(InterviewCompany::getId)));
    }

    @PreAuthorize("hasAuthority('company:view')")
    @GetMapping("/{id}")
    public ApiResponse<InterviewCompany> get(@PathVariable Long id) {
        return ApiResponse.ok(require(id));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('company:write')")
    public ApiResponse<InterviewCompany> create(@Valid @RequestBody CompanyRequest req, HttpServletRequest request) {
        checkSlugUnique(req.slug().trim(), null);
        InterviewCompany c = new InterviewCompany();
        c.setSlug(req.slug().trim());
        c.setName(req.name().trim());
        c.setDescription(req.description());
        c.setLogoAssetId(req.logoAssetId());
        c.setSortOrder(req.sortOrder() == null ? 0 : req.sortOrder());
        c.setMetaJson(categoryMeta(req.metaJson()));
        c.setStatus("draft");
        c.setVisibility(req.visibility() == null ? "public" : req.visibility());
        c.setEditorId(AdminSupport.adminId(request));
        companyMapper.insert(c);
        auditService.record(request, "create", "interview_company", c.getId(), null);
        return ApiResponse.ok(c);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('company:write')")
    public ApiResponse<InterviewCompany> update(@PathVariable Long id, @RequestBody InterviewCompany body,
                                                HttpServletRequest request) {
        InterviewCompany existing = require(id);
        if (StringUtils.hasText(body.getSlug())) {
            checkSlugUnique(body.getSlug().trim(), id);
        }
        body.setId(id);
        body.setStatus(null);   // 状态只走 /status 端点
        // metaJson 只认 category,question_count/levels 发布时重算
        body.setMetaJson(mergeCategory(existing.getMetaJson(), body.getMetaJson()));
        body.setEditorId(AdminSupport.adminId(request));
        companyMapper.updateById(body);
        auditService.record(request, "update", "interview_company", id, null);
        return ApiResponse.ok(companyMapper.selectById(id));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('company:write')")
    @RequireRecentAuth
    public ApiResponse<InterviewCompany> setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req,
                                                   HttpServletRequest request) {
        InterviewCompany c = require(id);
        if (!req.status().equals(c.getStatus())) {
            InterviewCompany patch = new InterviewCompany();
            patch.setId(id);
            patch.setStatus(req.status());
            if ("published".equals(req.status())) {
                ObjectNode stats = publishStats(id);
                if (c.getMetaJson() != null && c.getMetaJson().hasNonNull("category")) {
                    stats.put("category", c.getMetaJson().get("category").asText());
                }
                patch.setMetaJson(stats);
            }
            companyMapper.updateById(patch);
            auditService.record(request, "published".equals(req.status()) ? "publish" : "unpublish",
                    "interview_company", id, AuditService.diff(c.getStatus(), req.status()));
        }
        return ApiResponse.ok(companyMapper.selectById(id));
    }

    /** 当前关联的题目,顺序即 sortOrder */
    @PreAuthorize("hasAuthority('company:view')")
    @GetMapping("/{id}/questions")
    public ApiResponse<List<QuestionRef>> questions(@PathVariable Long id) {
        require(id);
        List<Long> qids = companyQuestionMapper.selectObjs(Wrappers.<CompanyQuestion>lambdaQuery()
                        .select(CompanyQuestion::getQuestionId)
                        .eq(CompanyQuestion::getCompanyId, id)
                        .orderByAsc(CompanyQuestion::getSortOrder))
                .stream().map(o -> ((Number) o).longValue()).toList();
        if (qids.isEmpty()) {
            return ApiResponse.ok(List.of());
        }
        Map<Long, String> titleById = questionMapper.selectList(Wrappers.<InterviewQuestion>lambdaQuery()
                        .select(InterviewQuestion::getId, InterviewQuestion::getTitle)
                        .in(InterviewQuestion::getId, qids))
                .stream().collect(Collectors.toMap(InterviewQuestion::getId, InterviewQuestion::getTitle));
        return ApiResponse.ok(qids.stream()
                .map(qid -> new QuestionRef(qid, titleById.get(qid)))
                .toList());
    }

    /** 整体替换公司关联的题目(顺序即 sortOrder) */
    @PutMapping("/{id}/questions")
    @PreAuthorize("hasAuthority('company:write')")
    public ApiResponse<Void> setQuestions(@PathVariable Long id, @Valid @RequestBody QuestionsRequest req,
                                          HttpServletRequest request) {
        require(id);
        LinkedHashSet<Long> ids = new LinkedHashSet<>(req.questionIds());
        if (!ids.isEmpty()) {
            long exist = questionMapper.selectCount(Wrappers.<InterviewQuestion>lambdaQuery()
                    .in(InterviewQuestion::getId, ids));
            if (exist != ids.size()) {
                throw BizException.badRequest("存在无效的题目 id");
            }
        }
        companyQuestionMapper.delete(Wrappers.<CompanyQuestion>lambdaQuery()
                .eq(CompanyQuestion::getCompanyId, id));
        int order = 0;
        for (Long qid : ids) {
            CompanyQuestion cq = new CompanyQuestion();
            cq.setCompanyId(id);
            cq.setQuestionId(qid);
            cq.setSortOrder(order++);
            companyQuestionMapper.insert(cq);
        }
        auditService.record(request, "update", "company_questions", id,
                objectMapper.createObjectNode().put("question_count", ids.size()));
        return ApiResponse.ok();
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('company:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) {
        require(id);
        companyMapper.deleteById(id);   // 公司-题目链接级联删除
        auditService.record(request, "delete", "interview_company", id, null);
        return ApiResponse.ok();
    }

    /** 创建时只取提交 metaJson 里的 category */
    private ObjectNode categoryMeta(JsonNode meta) {
        if (meta != null && meta.hasNonNull("category")) {
            String cat = meta.get("category").asText().trim();
            if (!cat.isEmpty()) {
                return objectMapper.createObjectNode().put("category", cat);
            }
        }
        return null;
    }

    /** 更新时把提交的 category 合并进现有统计,其余键不动 */
    private ObjectNode mergeCategory(JsonNode current, JsonNode submitted) {
        ObjectNode merged = (current == null || current.isNull())
                ? objectMapper.createObjectNode()
                : ((ObjectNode) current).deepCopy();
        if (submitted != null && submitted.hasNonNull("category")) {
            String cat = submitted.get("category").asText().trim();
            if (!cat.isEmpty()) {
                merged.put("category", cat);
            }
        }
        return merged;
    }

    /** 发布时缓存:{question_count, levels} */
    private ObjectNode publishStats(Long companyId) {
        List<Long> qids = companyQuestionMapper.selectObjs(Wrappers.<CompanyQuestion>lambdaQuery()
                        .select(CompanyQuestion::getQuestionId)
                        .eq(CompanyQuestion::getCompanyId, companyId))
                .stream().map(o -> ((Number) o).longValue()).toList();
        List<InterviewQuestion> questions = qids.isEmpty() ? List.of() : questionMapper.selectList(
                Wrappers.<InterviewQuestion>lambdaQuery()
                        .in(InterviewQuestion::getId, qids)
                        .eq(InterviewQuestion::getStatus, "published"));
        ObjectNode levels = objectMapper.createObjectNode();
        for (InterviewQuestion q : questions) {
            String level = q.getLevel() == null ? "unknown" : q.getLevel();
            levels.put(level, levels.path(level).asInt(0) + 1);
        }
        return objectMapper.createObjectNode()
                .put("question_count", questions.size())
                .set("levels", levels);
    }

    private InterviewCompany require(Long id) {
        InterviewCompany c = companyMapper.selectById(id);
        if (c == null) {
            throw BizException.notFound("公司不存在");
        }
        return c;
    }

    private void checkSlugUnique(String slug, Long excludeId) {
        InterviewCompany dup = companyMapper.selectOne(Wrappers.<InterviewCompany>lambdaQuery()
                .eq(InterviewCompany::getSlug, slug));
        if (dup != null && !dup.getId().equals(excludeId)) {
            throw BizException.badRequest("slug 已存在");
        }
    }
}
