import { describe, expect, it } from "vitest";

import { clamp } from "./clamp";

describe("clamp", () => {
  it("keeps a value between the limits", () => {
    expect(clamp(0.25, -1, 1)).toBe(0.25);
  });

  it.each([
    ["below the lower limit", 3, 6],
    ["above the upper limit", 22, 18],
  ])("stops a value %s at that limit", (_, value, limited) => {
    expect(clamp(value, 6, 18)).toBe(limited);
  });
});
