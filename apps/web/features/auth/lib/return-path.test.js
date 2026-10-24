import { describe, expect, it } from "vitest";

import { returnPath } from "./return-path";

describe("returnPath", () => {
  it.each([
    ["a path with a query and a fragment", "/settings/profile?tab=email#add"],
    ["a team's invite link", "/join/abc"],
  ])("gives %s back whole", (_, callbackUrl) => {
    expect(returnPath(callbackUrl)).toBe(callbackUrl);
  });

  it.each([
    ["an absolute URL", "https://example.com"],
    ["a protocol-relative URL", "//example.com"],
    ["a protocol-relative URL written /\\", "/\\example.com"],
    ["a protocol-relative URL written \\\\", "\\\\example.com"],
    ["a path a tab makes protocol-relative", "/\t/example.com"],
    ["a path a line break makes protocol-relative", "/\r\n/example.com"],
    ["a javascript: URL", "javascript:alert(1)"],
    ["a path without a leading slash", "settings/profile"],
    ["an empty value", ""],
    ["a missing value", undefined],
  ])("gives / for %s", (_, callbackUrl) => {
    expect(returnPath(callbackUrl)).toBe("/");
  });
});
