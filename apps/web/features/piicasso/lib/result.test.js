import { describe, expect, it } from "vitest";

import { describeResult } from "./result";

describe("describeResult", () => {
  it.each([
    [{ isSolved: true, strikes: 0 }, "Solved with no strikes"],
    [{ isSolved: true, strikes: 1 }, "Solved with 1 strike"],
    [{ isSolved: true, strikes: 2 }, "Solved with 2 strikes"],
    [{ isSolved: false, strikes: 3 }, "Not solved"],
  ])("describes %o as %s", (result, description) => {
    expect(describeResult(result)).toBe(description);
  });
});
