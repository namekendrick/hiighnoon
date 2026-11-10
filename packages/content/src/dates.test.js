import { describe, expect, it } from "vitest";

import { addDays, describeDates, latestStartedDate } from "./index.js";

describe("adding days", () => {
  it("moves a date on, across the end of a year", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  it("moves a date back for a negative number", () => {
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("the latest started date", () => {
  it.each([
    ["2027-01-02T09:59:59.999Z", "2027-01-02"],
    ["2027-01-02T10:00:00.000Z", "2027-01-03"],
  ])("at %s is today's date in UTC+14, %s", (moment, date) => {
    expect(latestStartedDate(new Date(moment))).toBe(date);
  });
});

describe("naming dates", () => {
  it("names a lone date by itself", () => {
    expect(describeDates(["2027-01-04"])).toBe("2027-01-04");
  });

  it("folds consecutive dates into a range", () => {
    expect(describeDates(["2027-01-04", "2027-01-05", "2027-01-06"])).toBe(
      "2027-01-04 through 2027-01-06",
    );
  });

  it("folds dates across the end of a month", () => {
    expect(describeDates(["2027-01-31", "2027-02-01"])).toBe(
      "2027-01-31 through 2027-02-01",
    );
  });

  it("names each run in turn", () => {
    expect(
      describeDates([
        "2027-01-04",
        "2027-01-05",
        "2027-01-09",
        "2027-01-11",
        "2027-01-12",
        "2027-01-13",
      ]),
    ).toBe(
      "2027-01-04 through 2027-01-05, 2027-01-09, 2027-01-11 through 2027-01-13",
    );
  });
});
