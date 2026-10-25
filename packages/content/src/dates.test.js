import { describe, expect, it } from "vitest";

import { describeDates } from "./index.js";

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
