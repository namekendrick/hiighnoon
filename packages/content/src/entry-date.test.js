import { describe, expect, it } from "vitest";

import { entryDateFor } from "./index.js";

const FROM_LAUNCH = ["2027-01-04", "2027-01-05", "2027-01-06"];

describe("the entry a local date shows", () => {
  it.each(FROM_LAUNCH)("is its own on the scheduled date %s", (date) => {
    expect(entryDateFor(date, FROM_LAUNCH)).toBe(date);
  });

  it("is consecutive for Pacific/Auckland and America/Los_Angeles at 2027-01-05T20:00Z, when Auckland is on 2027-01-06 and Los Angeles still on 2027-01-05", () => {
    const auckland = entryDateFor("2027-01-06", FROM_LAUNCH);
    const losAngeles = entryDateFor("2027-01-05", FROM_LAUNCH);

    expect([losAngeles, auckland]).toEqual(["2027-01-05", "2027-01-06"]);
  });

  it.each([
    ["the day before launch", "2027-01-03"],
    ["a date months before launch", "2026-10-24"],
    ["a date the year before launch", "2026-01-04"],
  ])("is the first on %s, %s", (_, localDate) => {
    expect(entryDateFor(localDate, FROM_LAUNCH)).toBe("2027-01-04");
  });

  it("is the first on the day after the last, then each of the others in turn, oldest first, wrapping around", () => {
    const daysAfterTheLast = [
      "2027-01-07",
      "2027-01-08",
      "2027-01-09",
      "2027-01-10",
      "2027-01-11",
    ];

    expect(
      daysAfterTheLast.map((localDate) => entryDateFor(localDate, FROM_LAUNCH)),
    ).toEqual([
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
      "2027-01-04",
      "2027-01-05",
    ]);
  });

  it.each([
    ["2027-04-01", "85 days", "2027-01-04"],
    ["2028-01-07", "366 days", "2027-01-06"],
  ])(
    "keeps cycling long after the last: %s, %s after it, shows %s",
    (localDate, _, date) => {
      expect(entryDateFor(localDate, FROM_LAUNCH)).toBe(date);
    },
  );

  it.each(["2027-01-06", "2027-01-07"])(
    "is the latest before it on %s, in a gap the check refuses",
    (localDate) => {
      const withAGap = ["2027-01-04", "2027-01-05", "2027-01-08"];

      expect(entryDateFor(localDate, withAGap)).toBe("2027-01-05");
    },
  );

  it.each(["2026-10-24", "2027-01-04", "2028-01-07"])(
    "is nothing on %s while no dates are scheduled",
    (localDate) => {
      expect(entryDateFor(localDate, [])).toBeNull();
    },
  );
});
