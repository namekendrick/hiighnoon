import { describe, expect, it } from "vitest";

import { hourOrNoon, localHourAt } from "./local-hour.js";

describe("localHourAt", () => {
  it.each([
    ["midnight", new Date(2026, 6, 15), 0],
    ["half past 1 in the afternoon", new Date(2026, 6, 15, 13, 30), 13.5],
    ["a minute before midnight", new Date(2026, 6, 15, 23, 59), 23 + 59 / 60],
  ])("reads the local hour at %s", (_, date, hour) => {
    expect(localHourAt(date)).toBeCloseTo(hour, 10);
  });
});

describe("hourOrNoon", () => {
  it("shows noon while the hour isn't known", () => {
    expect(hourOrNoon(null)).toBe(12);
  });

  it.each([
    ["midnight", 0],
    ["half past 7 in the morning", 7.5],
  ])("shows a known hour as it is, at %s", (_, hour) => {
    expect(hourOrNoon(hour)).toBe(hour);
  });
});
