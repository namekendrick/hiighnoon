import { describe, expect, it } from "vitest";

import { authErrorMessage } from "./auth-error-message";

const COPY = {
  codes: { INVALID_CODE: "That code is incorrect" },
  rateLimited: "Too many attempts",
  fallback: "Failed to verify code",
};

describe("authErrorMessage", () => {
  it("uses the copy for a code the call maps", () => {
    const error = {
      status: 401,
      code: "INVALID_CODE",
      message: "Invalid code",
    };

    expect(authErrorMessage(error, COPY)).toBe("That code is incorrect");
  });

  it("uses the rate-limit copy for a 429, which carries no code", () => {
    const error = {
      status: 429,
      message: "Too many requests. Please try again later.",
    };

    expect(authErrorMessage(error, COPY)).toBe("Too many attempts");
  });

  it("falls back instead of showing better-auth's message", () => {
    const error = {
      status: 400,
      code: "VALIDATION_ERROR",
      message: "[body.email] Invalid email address",
    };

    expect(authErrorMessage(error, COPY)).toBe("Failed to verify code");
  });

  it("falls back when the call maps no codes", () => {
    const error = { status: 500, message: "Internal Server Error" };

    expect(
      authErrorMessage(error, { rateLimited: "Slow down", fallback: "Failed" }),
    ).toBe("Failed");
  });
});
