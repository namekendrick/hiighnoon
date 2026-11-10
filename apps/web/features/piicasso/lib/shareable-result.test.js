import { describe, expect, it } from "vitest";

import { puzzleForPlayer } from "./puzzle-for-player";
import { shareableResult } from "./shareable-result";

const BLOB = "https://k3x9.public.blob.vercel-storage.com";

const HUB_URL = "https://hub.example.test";

// Puzzle #42, as read.
const PUZZLE = {
  id: "puzzle-42",
  date: "2026-12-16",
  phrase: "Don't rock-a-bye, baby!",
  paintings: [
    { imageUrl: `${BLOB}/1.webp`, artist: "Jackson Pollock", style: "Drip" },
    { imageUrl: `${BLOB}/2.webp`, artist: "Pablo Picasso", style: "Cubism" },
    { imageUrl: `${BLOB}/3.webp`, artist: "Piet Mondrian", style: "De Stijl" },
  ],
};

const LETTERS = ["D", "O", "N", "T", "R", "C", "K", "A", "B", "Y", "E"];

/**
 * The puzzle as the player sees it once it has ended with `progress`, as
 * stored.
 *
 * @param {{ guesses: string[], strikes: number, isSolved: boolean }} progress
 * @param {string} [phrase]
 */
const endedWith = (progress, phrase = PUZZLE.phrase) =>
  puzzleForPlayer({ ...PUZZLE, phrase }, progress);

describe("shareableResult", () => {
  it.each([
    [
      "piicasso #42 · solved with 1 strike",
      { guesses: ["Z", ...LETTERS], strikes: 1, isSolved: true },
    ],
    [
      "piicasso #42 · solved with no strikes",
      { guesses: LETTERS, strikes: 0, isSolved: true },
    ],
    [
      "piicasso #42 · solved with 2 strikes",
      { guesses: ["Z", "Q", ...LETTERS], strikes: 2, isSolved: true },
    ],
    [
      "piicasso #42 · not solved",
      { guesses: ["D", "Q", "Z", "X"], strikes: 3, isSolved: false },
    ],
  ])("gives %s, then the hub's URL on a line of its own", (line, progress) => {
    expect(shareableResult(endedWith(progress), HUB_URL)).toBe(
      `${line}\nhttps://hub.example.test`,
    );
  });

  it("never holds a letter of the phrase, though an ended puzzle shows them all", () => {
    const lost = { guesses: ["Q", "Z", "X"], strikes: 3, isSolved: false };

    expect(shareableResult(endedWith(lost, "Moonlight"), HUB_URL)).toBe(
      shareableResult(endedWith(lost, "Bubble bath"), HUB_URL),
    );
  });
});
