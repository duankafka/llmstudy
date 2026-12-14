package com.llmdojo.backend.security;

import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.qr.QrData;
import dev.samstevens.totp.recovery.RecoveryCodeGenerator;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import dev.samstevens.totp.time.TimeProvider;
import org.springframework.stereotype.Service;

/** TOTP 两步验证(RFC 6238):密钥生成、验证码校验、otpauth 二维码 URI、恢复码 */
@Service
public class TotpService {

    private final SecretGenerator secretGenerator = new DefaultSecretGenerator(32);
    private final CodeVerifier codeVerifier;
    private final RecoveryCodeGenerator recoveryCodeGenerator = new RecoveryCodeGenerator();

    public TotpService() {
        TimeProvider timeProvider = new SystemTimeProvider();
        this.codeVerifier = new DefaultCodeVerifier(
                new DefaultCodeGenerator(HashingAlgorithm.SHA1), timeProvider);
    }

    /** 生成 base32 密钥,由管理员扫码绑定 */
    public String generateSecret() {
        return secretGenerator.generate();
    }

    /** 校验 6 位动态码(允许 ±1 时间窗口误差) */
    public boolean verify(String secret, String code) {
        if (secret == null || code == null || !code.matches("\\d{6}")) {
            return false;
        }
        try {
            return codeVerifier.isValidCode(secret, code);
        } catch (Exception e) {
            return false;
        }
    }

    /** otpauth:// URI,后台 UI 用 JS 库渲染成二维码 */
    public String qrDataUri(String email, String secret) {
        QrData data = new QrData.Builder()
                .label("LLM Dojo:" + email)
                .secret(secret)
                .issuer("LLM Dojo")
                .build();
        return data.getUri();
    }

    /** 生成恢复码(仅绑定成功时展示一次,入库只存哈希) */
    public String[] generateRecoveryCodes() {
        return recoveryCodeGenerator.generateCodes(8);
    }
}
