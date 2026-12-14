package com.llmdojo.backend.controller.member;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.PageContent;
import com.llmdojo.backend.mapper.PageContentMapper;
import com.llmdojo.backend.service.member.MemberAccess;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 前台静态页 API(index / curriculum / playground / gpt2 / sign-in / account / progress / 404) */
@RestController
@RequestMapping("/api/pages")
@RequiredArgsConstructor
public class PageController {

    private final PageContentMapper pageMapper;

    @GetMapping("/{slug}")
    public ApiResponse<PageContent> page(@PathVariable String slug, HttpServletRequest request) {
        PageContent p = pageMapper.selectOne(Wrappers.<PageContent>lambdaQuery()
                .eq(PageContent::getSlug, slug).eq(PageContent::getStatus, "published"));
        if (p == null) {
            throw BizException.notFound("页面不存在");
        }
        MemberAccess.requireIfMember(p.getVisibility(), request);
        return ApiResponse.ok(p);
    }
}
