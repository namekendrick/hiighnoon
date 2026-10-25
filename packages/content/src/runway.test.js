import { describe, expect, it } from "vitest";

import { runwayOf } from "./index.js";

/** @param {string[]} dates */
function entriesOn(...dates) {
  return dates.map((date) => ({
    date,
    fields: { text: `Question for ${date}?` },
  }));
}

describe("a schedule's runway", () => {
  it("counts from today's date in UTC+14, so instants either side of midnight there differ by a day", () => {
    const entries = entriesOn("2027-01-30", "2027-01-31");

    expect(runwayOf(entries, new Date("2027-01-02T09:59:59.999Z")).days).toBe(
      30,
    );
    expect(runwayOf(entries, new Date("2027-01-02T10:00:00.000Z")).days).toBe(
      29,
    );
  });

  it.each([
    [30, "ok", "2027-01-02T12:00:00+14:00"],
    [29, "warn", "2027-01-03T12:00:00+14:00"],
    [14, "warn", "2027-01-18T12:00:00+14:00"],
    [13, "fail", "2027-01-19T12:00:00+14:00"],
  ])("gives %i days of runway the verdict %s", (days, verdict, moment) => {
    const entries = entriesOn("2027-01-30", "2027-01-31");

    expect(runwayOf(entries, new Date(moment))).toEqual({
      days,
      lastDate: "2027-01-31",
      verdict,
    });
  });

  it.each([
    ["yesterday", "2027-02-01T12:00:00+14:00"],
    ["a week ago", "2027-02-07T12:00:00+14:00"],
  ])("gives none to a schedule that ended %s", (_, moment) => {
    const entries = entriesOn("2027-01-30", "2027-01-31");

    expect(runwayOf(entries, new Date(moment))).toEqual({
      days: 0,
      lastDate: "2027-01-31",
      verdict: "fail",
    });
  });

  it("counts the dates before launch, which show the first entry", () => {
    const fromLaunch = entriesOn("2027-01-04", "2027-01-05");

    expect(runwayOf(fromLaunch, new Date("2026-10-25T12:00:00+14:00"))).toEqual(
      { days: 73, lastDate: "2027-01-05", verdict: "ok" },
    );
  });

  it("gives none to an empty schedule", () => {
    expect(runwayOf([], new Date("2027-01-02T12:00:00+14:00"))).toEqual({
      days: 0,
      lastDate: null,
      verdict: "fail",
    });
  });
});
