import { describe, expect, it } from "vitest";

import { resolveAuthBaseURL } from "../base-url.js";

describe("resolveAuthBaseURL", () => {
  it("uses the per-branch alias on preview, ignoring a production BETTER_AUTH_URL", () => {
    // Regression guard: a preview-created user lives only in that preview's Neon
    // branch, so the verify link must return to the preview origin — not the
    // production URL that Vercel scopes BETTER_AUTH_URL to.
    expect(
      resolveAuthBaseURL({
        VERCEL_ENV: "preview",
        VERCEL_BRANCH_URL: "app-git-feat-x.vercel.app",
        VERCEL_URL: "app-abc123.vercel.app",
        BETTER_AUTH_URL: "https://example.com",
      }),
    ).toBe("https://app-git-feat-x.vercel.app");
  });

  it("falls back to the per-deployment URL on preview when no branch alias", () => {
    expect(
      resolveAuthBaseURL({
        VERCEL_ENV: "preview",
        VERCEL_URL: "app-abc123.vercel.app",
        BETTER_AUTH_URL: "https://example.com",
      }),
    ).toBe("https://app-abc123.vercel.app");
  });

  it("uses the canonical BETTER_AUTH_URL in production", () => {
    expect(
      resolveAuthBaseURL({
        VERCEL_ENV: "production",
        VERCEL_BRANCH_URL: "app-git-main.vercel.app",
        BETTER_AUTH_URL: "https://example.com",
      }),
    ).toBe("https://example.com");
  });

  it("uses BETTER_AUTH_URL locally (no Vercel env)", () => {
    expect(
      resolveAuthBaseURL({ BETTER_AUTH_URL: "http://localhost:3000" }),
    ).toBe("http://localhost:3000");
  });

  it("returns undefined so better-auth can infer when nothing is configured", () => {
    expect(resolveAuthBaseURL({})).toBeUndefined();
    expect(resolveAuthBaseURL({ VERCEL_ENV: "preview" })).toBeUndefined();
  });
});
