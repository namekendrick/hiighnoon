import { describe, expect, it } from "vitest";

import { NO_PROGRESS, progressAfterGuess } from "./guessing";
import { puzzleForPlayer } from "./puzzle-for-player";
import { revealOrder } from "./reveal-order";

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
 * The puzzle as the player saw it after guessing `guesses`, and as the reply
 * to guessing `letter` next gives it.
 *
 * @param {string[]} guesses
 * @param {string} letter
 */
const guessing = (guesses, letter) => {
  const progress = guesses.reduce(
    (each, guess) => progressAfterGuess(PUZZLE.phrase, each, guess),
    NO_PROGRESS,
  );
  const before = puzzleForPlayer(PUZZLE, progress);
  const after = puzzleForPlayer(
    PUZZLE,
    progressAfterGuess(PUZZLE.phrase, progress, letter),
  );
  return /** @type {const} */ ([before, after]);
};

describe("revealOrder", () => {
  it("gives every tile a found letter fills, in reading order across words", () => {
    expect(revealOrder(...guessing(["O"], "B"))).toEqual([
      { word: 1, cell: 7 },
      { word: 2, cell: 0 },
      { word: 2, cell: 2 },
    ]);
  });

  it("gives none for a strike", () => {
    expect(revealOrder(...guessing(["O"], "Z"))).toEqual([]);
  });

  it("gives none for a letter already guessed", () => {
    expect(revealOrder(...guessing(["O", "B"], "B"))).toEqual([]);
  });

  it("gives every letter the player missed, in reading order, at the third strike", () => {
    expect(revealOrder(...guessing(["B", "Z", "O", "Q"], "X"))).toEqual([
      { word: 0, cell: 0 },
      { word: 0, cell: 2 },
      { word: 0, cell: 4 },
      { word: 1, cell: 0 },
      { word: 1, cell: 2 },
      { word: 1, cell: 3 },
      { word: 1, cell: 5 },
      { word: 1, cell: 8 },
      { word: 1, cell: 9 },
      { word: 2, cell: 1 },
      { word: 2, cell: 3 },
    ]);
  });

  it("gives only the last letter's tiles for the guess that solves it", () => {
    expect(
      revealOrder(
        ...guessing(["D", "O", "N", "T", "R", "C", "K", "A", "B", "Y"], "E"),
      ),
    ).toEqual([{ word: 1, cell: 9 }]);
  });
});
