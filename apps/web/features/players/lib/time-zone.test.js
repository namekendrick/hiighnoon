import { describe, expect, it } from "vitest";

import { isTimeZone } from "./time-zone";

describe("isTimeZone", () => {
  it.each([
    "Pacific/Auckland",
    "America/Los_Angeles",
    "Asia/Kolkata",
    "America/Argentina/Buenos_Aires",
    "Etc/GMT+5",
  ])("accepts the IANA time zone name %s", (timeZone) => {
    expect(isTimeZone(timeZone)).toBe(true);
  });

  it("accepts UTC", () => {
    expect(isTimeZone("UTC")).toBe(true);
  });

  it("accepts America/Argentina/ComodRivadavia, the longest IANA name", () => {
    expect(isTimeZone("America/Argentina/ComodRivadavia")).toBe(true);
  });

  it("refuses an overlong string", () => {
    expect(isTimeZone(`America/${"A".repeat(200)}`)).toBe(false);
  });

  it.each(["+05:30", "-08:00", "+0530", "+05", "−05:30"])(
    "refuses the raw UTC offset %s",
    (offset) => {
      expect(isTimeZone(offset)).toBe(false);
    },
  );

  it.each(["Garbage/Zone", "Not a zone", "Europe/London/", ""])(
    "refuses the garbage %j",
    (garbage) => {
      expect(isTimeZone(garbage)).toBe(false);
    },
  );

  it.each([
    ["nothing", undefined],
    ["null", null],
    ["a number", 330],
    ["an object", { timeZone: "Pacific/Auckland" }],
  ])("refuses %s, which isn't a string", (_, value) => {
    expect(isTimeZone(value)).toBe(false);
  });
});
