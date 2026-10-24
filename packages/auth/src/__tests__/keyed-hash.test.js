import { afterEach, describe, expect, it, vi } from "vitest";

import { keyedHash } from "../keyed-hash.js";

describe("keyedHash", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is an HMAC-SHA256 of the labelled value, keyed with the auth secret", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret");
    expect(keyedHash("purpose", "ada@example.test")).toBe(
      "95e903457353ac97046ca4be067e567b66d24c1ab74047e83067785d7d16f58c",
    );
  });

  it("hashes the same value apart under different labels", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "test-secret");
    expect(keyedHash("one", "ada@example.test")).not.toBe(
      keyedHash("two", "ada@example.test"),
    );
  });

  it("refuses to hash without the auth secret", () => {
    vi.stubEnv("BETTER_AUTH_SECRET", "");
    expect(() => keyedHash("purpose", "ada@example.test")).toThrow(
      "BETTER_AUTH_SECRET",
    );
  });
});
