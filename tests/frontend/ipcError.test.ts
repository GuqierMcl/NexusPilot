import { expect, test } from "bun:test";

import {
    formatIpcError,
    isIAppError,
    normalizeIpcError,
    shouldRetryIpcError,
} from "../../src/lib/ipc-error";
import type { ErrorCode, IAppError } from "../../src/types/ipc/errors";

const supportedCodes: ErrorCode[] = [
    "AUTH_FAILED",
    "NETWORK_TIMEOUT",
    "OPERATION_TIMEOUT",
    "OPERATION_OUTCOME_UNKNOWN",
    "QUERY_SYNTAX_ERROR",
    "RESOURCE_NOT_FOUND",
    "VALIDATION_FAILED",
    "RESOURCE_CONFLICT",
    "FEATURE_UNAVAILABLE",
    "PERMISSION_DENIED",
    "SYSTEM_INTERNAL",
    "OPERATION_CANCELED",
];

for (const code of supportedCodes) {
    test(`preserves structured IPC errors with code ${code}`, () => {
        const error: IAppError = {
            code,
            message: "Backend explanation",
            runtimeImpact: "businessOnly",
        };

        expect(isIAppError(error)).toBe(true);
        expect(normalizeIpcError(error)).toBe(error);
    });
}

test("shows the backend explanation for unsupported features", () => {
    const error: IAppError = {
        code: "FEATURE_UNAVAILABLE",
        message: "Server does not support this feature",
        runtimeImpact: "businessOnly",
    };

    expect(formatIpcError(error)).toBe("功能不可用：Server does not support this feature");
    expect(shouldRetryIpcError(0, error)).toBe(false);
});

test("shows the backend explanation for insufficient permissions", () => {
    const error: IAppError = {
        code: "PERMISSION_DENIED",
        message: "Permission is required",
        runtimeImpact: "businessOnly",
    };

    expect(formatIpcError(error)).toBe("权限不足：Permission is required");
    expect(shouldRetryIpcError(0, error)).toBe(false);
});

for (const code of ["UNKNOWN", "toString", "__proto__", 42]) {
    test(`rejects an invalid IPC error code: ${code}`, () => {
        const error = {
            code,
            message: "Unexpected result",
            runtimeImpact: "retryable",
        };

        expect(isIAppError(error)).toBe(false);
        expect(normalizeIpcError(error).code).toBe("SYSTEM_INTERNAL");
        expect(normalizeIpcError(error).runtimeImpact).toBe("businessOnly");
        expect(shouldRetryIpcError(0, error)).toBe(false);
    });
}
