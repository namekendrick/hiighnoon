import { describe, expect, it } from "vitest";

import { MAX_ANSWER_LENGTH } from "@/features/iicebreaker/schemas/answer";

import { answerSizeOf } from "./answer-size";

/**
 * An answer of `length` characters in words of four letters, short enough to
 * fit across a phone at any size.
 *
 * @param {number} length
 */
const answerOfLength = (length) => "zzzz ".repeat(length).slice(0, length);

describe("answerSizeOf", () => {
  it.each([
    [1, 60, 72],
    [20, 60, 72],
    [21, 48, 60],
    [50, 48, 60],
    [51, 36, 48],
    [100, 36, 48],
    [101, 30, 36],
    [150, 30, 36],
    [151, 24, 30],
    [250, 24, 30],
    [251, 20, 24],
    [MAX_ANSWER_LENGTH, 20, 24],
    [400, 20, 24],
    [401, 18, 20],
  ])(
    "sizes an answer of %i characters at %ipx on a phone and %ipx from 768px",
    (length, phone, wide) => {
      expect(answerSizeOf(answerOfLength(length))).toEqual({ phone, wide });
    },
  );

  it("counts each emoji as one character", () => {
    expect(answerSizeOf("👩🏽‍💻 ".repeat(10))).toEqual({ phone: 60, wide: 72 });
  });

  it.each([
    ["a 13-character word", "Extraordinary", 36],
    ["a 13-character word among short ones", "An extraordinary day", 36],
    ["a 16-character word", "Responsibilities", 30],
    ["a 20-character word", "Internationalization", 24],
  ])(
    "sizes a short answer with %s down on a phone until the word fits across one 375px wide",
    (_, answer, phone) => {
      expect(answerSizeOf(answer)).toEqual({ phone, wide: 72 });
    },
  );

  it("keeps a short answer of short words at its size on a phone", () => {
    expect(answerSizeOf("Pancakes in bed")).toEqual({ phone: 60, wide: 72 });
  });

  it("leaves a longer answer at its size on a phone when its longest word fits", () => {
    const answer = `Responsibilities ${answerOfLength(100)}`;

    expect(answerSizeOf(answer)).toEqual({ phone: 30, wide: 36 });
  });

  it("sizes an answer with a word too long to fit across a phone at the smallest size there", () => {
    expect(answerSizeOf("z".repeat(40))).toEqual({ phone: 18, wide: 60 });
  });

  it("ends a word at a line break as at a space", () => {
    expect(answerSizeOf("Pancakes\nin bed")).toEqual({ phone: 60, wide: 72 });
  });
});
