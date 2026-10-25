import { describe, expect, it } from "vitest";

import { dayLabel } from "./day-label";

// A Sunday.
const VIEWER_DATE = "2026-10-25";

describe("dayLabel", () => {
  it("shows a room from the viewer's own date as Today", () => {
    expect(dayLabel("2026-10-25", VIEWER_DATE)).toBe("Today");
  });

  it.each([
    ["the day before the viewer's", "2026-10-24", "2026-10-25"],
    ["the last day of the month before", "2026-09-30", "2026-10-01"],
    ["the last day of the year before", "2026-12-31", "2027-01-01"],
  ])("shows a room from %s as Yesterday", (_, date, viewerDate) => {
    expect(dayLabel(date, viewerDate)).toBe("Yesterday");
  });

  it.each([
    ["2026-10-23", "Friday"],
    ["2026-10-21", "Wednesday"],
    ["2026-10-19", "Monday"],
  ])(
    "shows a room from %s, earlier in the viewer's past week, as %s",
    (date, weekday) => {
      expect(dayLabel(date, VIEWER_DATE)).toBe(weekday);
    },
  );

  it.each([
    ["a week before the viewer's, on the same weekday", "2026-10-18", "Oct 18"],
    ["earlier in the viewer's year", "2026-03-14", "Mar 14"],
    ["the first day of the viewer's year", "2026-01-01", "Jan 1"],
  ])("shows a room from %s as its date", (_, date, label) => {
    expect(dayLabel(date, VIEWER_DATE)).toBe(label);
  });

  it.each([
    ["the year before", "2025-12-31", "Dec 31, 2025"],
    ["the same day a year before", "2025-10-25", "Oct 25, 2025"],
    ["years before", "2023-03-14", "Mar 14, 2023"],
  ])("shows a room from %s as its date with its year", (_, date, label) => {
    expect(dayLabel(date, VIEWER_DATE)).toBe(label);
  });

  it("shows a room from the year before, within the viewer's past week, as its weekday", () => {
    expect(dayLabel("2026-12-30", "2027-01-02")).toBe("Wednesday");
  });

  it.each([
    ["the day after the viewer's", "2026-10-26", "2026-10-25", "Oct 26"],
    ["the year after the viewer's", "2027-01-01", "2026-12-31", "Jan 1, 2027"],
  ])(
    "shows a room from %s, as a time zone ahead can start, as its date",
    (_, date, viewerDate, label) => {
      expect(dayLabel(date, viewerDate)).toBe(label);
    },
  );
});
