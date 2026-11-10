import { describe, expect, it } from "vitest";

import { guessSchema } from "./guess";

describe("guessSchema", () => {
  it.each([["E"], ["e"], ["Z"], ["a"]])("accepts %s", (letter) => {
    expect(guessSchema.safeParse(letter)).toEqual({
      success: true,
      data: letter,
    });
  });

  it.each([
    ["a digit", "7"],
    ["two letters", "ab"],
    ["an empty guess", ""],
    ["an accented letter", "é"],
    ["a letter with a combining accent", "é"],
    ["a space", " "],
    ["a punctuation mark", "'"],
    ["nothing", undefined],
  ])("refuses %s, asking for one letter", (_, guess) => {
    expect(guessSchema.safeParse(guess).error?.issues).toMatchObject([
      { message: "Guess one letter, from A to Z." },
    ]);
  });
});
