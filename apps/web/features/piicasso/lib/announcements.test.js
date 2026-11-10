import { describe, expect, it } from "vitest";

import { describeGuess } from "./announcements";
import { puzzleForPlayer } from "./puzzle-for-player";

const BLOB = "https://k3x9.public.blob.vercel-storage.com";

const PUZZLE = {
  id: "puzzle-3",
  date: "2026-11-07",
  phrase: "Don't rock-a-bye, baby!",
  paintings: [
    { imageUrl: `${BLOB}/1.webp`, artist: "Jackson Pollock", style: "Drip" },
    { imageUrl: `${BLOB}/2.webp`, artist: "Pablo Picasso", style: "Cubism" },
    { imageUrl: `${BLOB}/3.webp`, artist: "Piet Mondrian", style: "De Stijl" },
  ],
};

/**
 * The puzzle as the player sees it with `progress`, as stored.
 *
 * @param {{ guesses: string[], strikes: number, isSolved: boolean | null }} progress
 * @param {string} [phrase]
 */
const viewedWith = (progress, phrase = PUZZLE.phrase) =>
  puzzleForPlayer({ ...PUZZLE, phrase }, progress);

describe("describeGuess", () => {
  it("says how many times a letter found is in the phrase", () => {
    const puzzle = viewedWith({ guesses: ["A"], strikes: 0, isSolved: null });

    expect(describeGuess(puzzle, "A")).toBe("A is in the phrase, 2 times.");
  });

  it("says a letter found once is in the phrase once", () => {
    const puzzle = viewedWith({ guesses: ["E"], strikes: 0, isSolved: null });

    expect(describeGuess(puzzle, "E")).toBe("E is in the phrase, once.");
  });

  it.each([
    [["Q"], 1, "Q isn't in the phrase. 1 of 3 strikes."],
    [["Z", "Q"], 2, "Q isn't in the phrase. 2 of 3 strikes."],
  ])("counts the strikes after a strike", (guesses, strikes, description) => {
    const puzzle = viewedWith({ guesses, strikes, isSolved: null });

    expect(describeGuess(puzzle, "Q")).toBe(description);
  });

  it("gives the result of a guess that solves the puzzle", () => {
    const puzzle = viewedWith({
      guesses: ["Z", "D", "O", "N", "T", "R", "C", "K", "A", "B", "Y", "E"],
      strikes: 1,
      isSolved: true,
    });

    expect(describeGuess(puzzle, "E")).toBe("Solved with 1 strike.");
  });

  it.each([
    ["ends in a full stop of its own", "Bubble bath", "Bubble bath."],
    [
      "keeps its own closing mark",
      "Don't rock-a-bye, baby!",
      "Don't rock-a-bye, baby!",
    ],
  ])(
    "gives the phrase after the third strike, which %s",
    (_, phrase, sentence) => {
      const puzzle = viewedWith(
        { guesses: ["Q", "Z", "X"], strikes: 3, isSolved: false },
        phrase,
      );

      expect(describeGuess(puzzle, "X")).toBe(
        `Not solved. The phrase was ${sentence}`,
      );
    },
  );
});
