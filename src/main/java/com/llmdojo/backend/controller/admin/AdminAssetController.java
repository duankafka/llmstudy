package com.llmdojo.backend.controller.admin;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.common.BizException;
import com.llmdojo.backend.entity.Asset;
import com.llmdojo.backend.mapper.AssetMapper;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import com.llmdojo.backend.service.admin.AdminSupport;
import com.llmdojo.backend.service.admin.AuditService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Set;

/** 静态资产:上传按 sha256 去重,磁盘落盘 storage/,对外 /storage/** */
@RestController
@RequestMapping("/api/admin/assets")
@RequiredArgsConstructor
public class AdminAssetController {

    private static final Set<String> KINDS = Set.of("font", "image", "logo", "icon", "other");

    private final AssetMapper assetMapper;
    private final AuditService auditService;

    @Value("${llmdojo.storage-dir:storage}")
    private String storageDir;

    @PreAuthorize("hasAuthority('asset:view')")
    @GetMapping
    public ApiResponse<Page<Asset>> list(@RequestParam(defaultValue = "1") long page,
                                         @RequestParam(defaultValue = "20") long size,
                                         @RequestParam(required = false) String kind) {
        return ApiResponse.ok(assetMapper.selectPage(new Page<>(page, size),
                Wrappers.<Asset>lambdaQuery()
                        .eq(StringUtils.hasText(kind), Asset::getKind, kind)
                        .orderByDesc(Asset::getId)));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('asset:write')")
    public ApiResponse<Asset> upload(@RequestParam("file") MultipartFile file,
                                     @RequestParam(required = false) String kind,
                                     @RequestParam(required = false) String alt,
                                     HttpServletRequest request) throws IOException {
        if (file.isEmpty()) {
            throw BizException.badRequest("文件为空");
        }
        byte[] data = file.getBytes();
        String sha = sha256(data);
        Asset existing = assetMapper.selectOne(Wrappers.<Asset>lambdaQuery().eq(Asset::getSha256, sha));
        if (existing != null) {
            return ApiResponse.ok(existing);
        }
        String rel = sha.substring(0, 2) + "/" + sha + "." + ext(file.getOriginalFilename());
        Path dir = Path.of(storageDir).toAbsolutePath().normalize();
        Path target = dir.resolve(rel);
        Files.createDirectories(target.getParent());
        Files.write(target, data);

        Asset a = new Asset();
        a.setFilename(file.getOriginalFilename());
        a.setStoragePath(target.toString());
        a.setUrlPath("/storage/" + rel);
        a.setMime(file.getContentType());
        a.setSize(file.getSize());
        a.setSha256(sha);
        a.setKind(kind != null && KINDS.contains(kind) ? kind : "other");
        a.setAlt(alt);
        a.setUploadedBy(AdminSupport.adminId(request));
        assetMapper.insert(a);
        auditService.record(request, "create", "asset", a.getId(), null);
        return ApiResponse.ok(a);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('asset:write')")
    @RequireRecentAuth
    public ApiResponse<Void> delete(@PathVariable Long id, HttpServletRequest request) throws IOException {
        Asset a = assetMapper.selectById(id);
        if (a == null) {
            throw BizException.notFound("资产不存在");
        }
        assetMapper.deleteById(id);
        if (StringUtils.hasText(a.getStoragePath())) {
            Files.deleteIfExists(Path.of(a.getStoragePath()));
        }
        auditService.record(request, "delete", "asset", id, null);
        return ApiResponse.ok();
    }

    private String ext(String filename) {
        String name = StringUtils.hasText(filename) ? filename : "file";
        int dot = name.lastIndexOf('.');
        String ext = dot >= 0 ? name.substring(dot + 1).toLowerCase().replaceAll("[^a-z0-9]", "") : "bin";
        if (ext.isEmpty() || ext.length() > 10) {
            ext = "bin";
        }
        return ext;
    }

    private String sha256(byte[] data) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(data);
            StringBuilder sb = new StringBuilder();
            for (byte b : hash) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
