package com.llmdojo.backend.common;

import lombok.Getter;

@Getter
public class BizException extends RuntimeException {

    /** HTTP 状态码 */
    private final int httpStatus;
    /** 业务错误码 */
    private final int code;

    public BizException(int httpStatus, int code, String message) {
        super(message);
        this.httpStatus = httpStatus;
        this.code = code;
    }

    public static BizException unauthorized(String message) {
        return new BizException(401, 401, message);
    }

    public static BizException forbidden(String message) {
        return new BizException(403, 403, message);
    }

    public static BizException badRequest(String message) {
        return new BizException(400, 400, message);
    }

    public static BizException notFound(String message) {
        return new BizException(404, 404, message);
    }

    /** 428:敏感操作需要重新验证身份 */
    public static BizException reauthRequired() {
        return new BizException(428, 428, "需要重新验证身份");
    }
}
