import { describe, expect, it } from "vitest";

import { charactersOf } from "./characters";

describe("charactersOf", () => {
  it("splits text into its characters", () => {
    expect(charactersOf("Zoë, 42!")).toEqual([
      "Z",
      "o",
      "ë",
      ",",
      " ",
      "4",
      "2",
      "!",
    ]);
  });

  it.each([
    ["an emoji sequence", "👩🏽‍💻"],
    ["a flag", "🇳🇿"],
    ["a letter that carries a combining accent", "é"],
    ["a Thai letter with the vowel mark it sits on", "สุ"],
  ])("keeps %s whole, as a reader sees it", (_, character) => {
    expect(charactersOf(`${character}${character}`)).toEqual([
      character,
      character,
    ]);
  });

  it("gives no characters for empty text", () => {
    expect(charactersOf("")).toEqual([]);
  });
});
