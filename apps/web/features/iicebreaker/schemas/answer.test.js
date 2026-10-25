import { describe, expect, it } from "vitest";

import { answerSchema } from "./answer";

// A kiss between two people with their skin tones: one character of 10 code
// points, as long as an emoji gets.
const LONGEST_EMOJI = "👩🏻‍❤️‍💋‍👨🏼";

describe("answerSchema", () => {
  it("trims the spaces around an answer", () => {
    expect(answerSchema.parse({ answer: "  Learn to surf  " })).toEqual({
      answer: "Learn to surf",
    });
  });

  it("accepts an answer of 280 characters", () => {
    const answer = "x".repeat(280);

    expect(answerSchema.safeParse({ answer }).success).toBe(true);
  });

  it("refuses an answer of 281 characters", () => {
    const answer = "x".repeat(281);

    expect(answerSchema.safeParse({ answer }).error?.issues).toMatchObject([
      { message: "Keep your answer to 280 characters or fewer" },
    ]);
  });

  it("counts the length after trimming, so spaces around 280 characters pass", () => {
    const answer = `  ${"x".repeat(280)}  `;

    expect(answerSchema.safeParse({ answer }).success).toBe(true);
  });

  it.each([
    ["emoji", "👩🏽‍💻"],
    ["flags", "🇳🇿"],
    ["letters that carry a combining accent", "e\u0301"],
  ])("counts whole characters, so 280 %s fit", (_, character) => {
    const answer = character.repeat(280);

    expect(answerSchema.parse({ answer })).toEqual({ answer });
  });

  it("accepts 280 of the longest emoji, at 10 code points each", () => {
    const answer = LONGEST_EMOJI.repeat(280);

    expect(answerSchema.parse({ answer })).toEqual({ answer });
  });

  it("accepts an answer of 4,480 code points, 16 for each character it may have", () => {
    const answer = `e${"́".repeat(4_479)}`;

    expect(answerSchema.safeParse({ answer }).success).toBe(true);
  });

  it("refuses an answer past 4,480 code points, though it's one character carrying marks", () => {
    const answer = `e${"́".repeat(4_480)}`;

    expect(answerSchema.safeParse({ answer }).error?.issues).toMatchObject([
      { message: "Keep your answer to 280 characters or fewer" },
    ]);
  });

  it.each([
    ["a blank answer", ""],
    ["an answer of only spaces", "   "],
    ["an answer of only line breaks and spaces", " \n \n "],
    [
      "an answer of only zero-width spaces, which shows nothing",
      "\u200B\u200B",
    ],
  ])("refuses %s", (_, answer) => {
    expect(answerSchema.safeParse({ answer }).error?.issues).toMatchObject([
      { message: "Enter an answer" },
    ]);
  });

  it.each([
    ["a line break", "Fluent Portuguese\nJuggling"],
    ["a blank line", "Fluent Portuguese\n\nJuggling"],
  ])("keeps the lines of an answer split by %s", (_, answer) => {
    expect(answerSchema.parse({ answer })).toEqual({ answer });
  });

  it.each([
    ["a tab", "Learn\tto surf"],
    ["a null character", "Learn to surf\u0000"],
    ["an escape character", "\u001b[31mLearn to surf"],
  ])("refuses an answer holding %s", (_, answer) => {
    expect(answerSchema.safeParse({ answer }).error?.issues).toMatchObject([
      {
        message: "Remove the tabs and other hidden characters from your answer",
      },
    ]);
  });

  it.each([
    ["a right-to-left override", "\u202ELearn to surf"],
    ["a right-to-left mark", "Learn to surf\u200F"],
    ["a right-to-left isolate", "\u2067Learn to surf\u2069"],
    ["an Arabic letter mark", "\u061CLearn to surf"],
  ])(
    "refuses an answer holding %s, which reorders the text around it",
    (_, answer) => {
      expect(answerSchema.safeParse({ answer }).error?.issues).toMatchObject([
        { message: "Remove the hidden characters that change text direction" },
      ]);
    },
  );
});
