import { describe, expect, it } from "vitest";

import { MAX_ANSWER_LENGTH } from "@/features/iicebreaker/schemas/answer";

import { typewriter } from "./typewriter";

describe("typewriter", () => {
  it.each([
    [0, ""],
    [49, ""],
    [50, "A"],
    [100, "A "],
    [549, "A long bat"],
    [550, "A long bath"],
  ])(
    "types a short answer at 50 ms a character: after %i ms, %j",
    (elapsed, typed) => {
      expect(typewriter("A long bath", elapsed)).toBe(typed);
    },
  );

  it("has typed nothing before it begins", () => {
    expect(typewriter("A long bath", -10)).toBe("");
  });

  it.each([
    [100, 50],
    [MAX_ANSWER_LENGTH, 140],
  ])(
    "speeds up for an answer of %i characters, which is half typed after 750 ms",
    (length, halfway) => {
      expect(typewriter("z".repeat(length), 750)).toBe("z".repeat(halfway));
    },
  );

  it.each([31, 100, MAX_ANSWER_LENGTH])(
    "has typed out an answer of %i characters whole after 1.5 seconds",
    (length) => {
      const answer = "z".repeat(length);

      expect(typewriter(answer, 1500)).toBe(answer);
    },
  );

  it.each([
    ["an emoji", "👩🏽‍💻 at my desk", 50, "👩🏽‍💻"],
    [
      "a letter with its combining accent",
      "Cafe\u0301 au lait",
      200,
      "Cafe\u0301",
    ],
  ])("types %s whole, as one character", (_, answer, elapsed, typed) => {
    expect(typewriter(answer, elapsed)).toBe(typed);
  });

  it("shows the whole answer at once with reduced motion", () => {
    expect(typewriter("A long bath", 0, { reducedMotion: true })).toBe(
      "A long bath",
    );
  });
});
