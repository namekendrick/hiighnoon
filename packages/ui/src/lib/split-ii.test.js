import { describe, expect, it } from "vitest";

import { APP_NAME } from "@workspace/config";

import { splitIi } from "./split-ii.js";

describe("splitIi", () => {
  it.each([
    ["iicebreaker", { before: "", after: "cebreaker" }],
    ["piicasso", { before: "p", after: "casso" }],
    [APP_NAME, { before: "h", after: "ghnoon" }],
    ["kiiwii", { before: "k", after: "wii" }],
    ["iii", { before: "", after: "i" }],
  ])("splits %s around its first ii", (name, parts) => {
    expect(splitIi(name)).toEqual(parts);
  });

  it.each(["trivia", "quiz", ""])("leaves %j unsplit", (name) => {
    expect(splitIi(name)).toBeNull();
  });
});
