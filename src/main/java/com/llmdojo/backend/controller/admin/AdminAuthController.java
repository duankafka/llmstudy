package com.llmdojo.backend.controller.admin;

import com.llmdojo.backend.common.ApiResponse;
import com.llmdojo.backend.security.admin.AdminAuthService;
import com.llmdojo.backend.security.admin.RequireRecentAuth;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 后台管理员认证接口。登录四步曲:login → (totp-login | recovery-login) → 会话 */
@RestController
@RequestMapping("/api/admin/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    public record LoginRequest(@NotBlank String email, @NotBlank String password) {
    }

    public record TotpLoginRequest(@NotBlank String tempToken, @NotBlank String code) {
    }

    public record RecoveryLoginRequest(@NotBlank String tempToken, @NotBlank String recoveryCode) {
    }

    public record BootstrapRequest(@NotBlank @Email String email,
                                   @NotBlank @Size(min = 8, max = 72) String password,
                                   @NotBlank String displayName) {
    }

    /** TOTP 用户传 code;未开 TOTP 的管理员传 password */
    public record TotpCodeRequest(String code, String password) {
    }

    public record TotpSetupRequest(@NotBlank String tempToken, @NotBlank String code) {
    }

    private final AdminAuthService authService;

    @PostMapping("/login")
    public ApiResponse<AdminAuthService.LoginResult> login(@Valid @RequestBody LoginRequest req,
                                                           HttpServletRequest request, HttpServletResponse response) {
        return ApiResponse.ok(authService.login(req.email(), req.password(), ip(request), ua(request), response));
    }

    @PostMapping("/totp-login")
    public ApiResponse<AdminAuthService.LoginResult> totpLogin(@Valid @RequestBody TotpLoginRequest req,
                                                               HttpServletRequest request, HttpServletResponse response) {
        return ApiResponse.ok(authService.totpLogin(req.tempToken(), req.code(), ip(request), ua(request), response));
    }

    @PostMapping("/recovery-login")
    public ApiResponse<AdminAuthService.LoginResult> recoveryLogin(@Valid @RequestBody RecoveryLoginRequest req,
                                                                   HttpServletRequest request, HttpServletResponse response) {
        return ApiResponse.ok(authService.recoveryLogin(req.tempToken(), req.recoveryCode(),
                ip(request), ua(request), response));
    }

    @PostMapping("/bootstrap")
    public ApiResponse<AdminAuthService.LoginResult> bootstrap(@Valid @RequestBody BootstrapRequest req,
                                                               HttpServletRequest request, HttpServletResponse response) {
        return ApiResponse.ok(authService.bootstrap(req.email(), req.password(), req.displayName(),
                ip(request), ua(request), response));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        authService.logout(request, response);
        return ApiResponse.ok();
    }

    @GetMapping("/me")
    public ApiResponse<AdminAuthService.AdminView> me(HttpServletRequest request) {
        return ApiResponse.ok(authService.me(request));
    }

    /** 敏感操作前重新验证 TOTP(刷新 10 分钟窗口) */
    @PostMapping("/reverify")
    public ApiResponse<Void> reverify(@Valid @RequestBody TotpCodeRequest req, HttpServletRequest request) {
        authService.reverify(req.code(), req.password(), request);
        return ApiResponse.ok();
    }

    @PostMapping("/totp/setup")
    public ApiResponse<AdminAuthService.TotpSetup> totpSetup(HttpServletRequest request) {
        return ApiResponse.ok(authService.totpSetup(request));
    }

    @PostMapping("/totp/verify-setup")
    public ApiResponse<List<String>> totpVerifySetup(@Valid @RequestBody TotpSetupRequest req,
                                                     HttpServletRequest request) {
        return ApiResponse.ok(authService.totpVerifySetup(req.tempToken(), req.code(), request));
    }

    @PostMapping("/totp/disable")
    @RequireRecentAuth
    public ApiResponse<Void> totpDisable(@Valid @RequestBody TotpCodeRequest req, HttpServletRequest request) {
        authService.totpDisable(req.code(), request);
        return ApiResponse.ok();
    }

    private String ip(HttpServletRequest request) {
        return request.getRemoteAddr();
    }

    private String ua(HttpServletRequest request) {
        return request.getHeader("User-Agent");
    }
}
