import { describe, expect, it } from "vitest";

import { puzzleNumberOf } from "./puzzle-number";

describe("puzzleNumberOf", () => {
  it("numbers the puzzle on the hub's launch date, 2026-11-15, #1", () => {
    expect(puzzleNumberOf("2026-11-15")).toBe(1);
  });

  it("numbers the puzzle on the day after launch #2", () => {
    expect(puzzleNumberOf("2026-11-16")).toBe(2);
  });

  it.each([
    ["the first day of the next year", "2027-01-01", 48],
    ["a year after launch", "2027-11-15", 366],
    ["a year and a day after launch", "2027-11-16", 367],
  ])("counts on to the puzzle on %s, %s, as #%i", (_, date, number) => {
    expect(puzzleNumberOf(date)).toBe(number);
  });
});
