import { describe, expect, it } from "vitest";

import { NO_PROGRESS, progressAfterGuess } from "./guessing";
import { puzzleForPlayer } from "./puzzle-for-player";

const BLOB = "https://k3x9.public.blob.vercel-storage.com";

const PUZZLE = {
  id: "puzzle-10",
  date: "2026-11-14",
  phrase: "Bubble bath",
  paintings: [
    { imageUrl: `${BLOB}/1.webp`, artist: "Jackson Pollock", style: "Drip" },
    { imageUrl: `${BLOB}/2.webp`, artist: "Pablo Picasso", style: "Cubism" },
    { imageUrl: `${BLOB}/3.webp`, artist: "Piet Mondrian", style: "De Stijl" },
  ],
};

/**
 * The player's progress after guessing each of `letters` in turn.
 *
 * @param {string} phrase
 * @param {string[]} letters
 */
const progressAfter = (phrase, letters) =>
  letters.reduce(
    (progress, letter) => progressAfterGuess(phrase, progress, letter),
    NO_PROGRESS,
  );

/**
 * The tiles of `phrase` as the player sees them after guessing `letters`,
 * each its letter or `null` while it's blank, word by word.
 *
 * @param {string} phrase
 * @param {string[]} letters
 */
const tilesAfter = (phrase, letters) =>
  puzzleForPlayer(
    { ...PUZZLE, phrase },
    progressAfter(phrase, letters),
  ).words.map((cells) =>
    cells.flatMap((cell) => (cell.kind === "tile" ? [cell.letter] : [])),
  );

describe("progressAfterGuess", () => {
  it("fills every tile a letter in the phrase belongs in, whatever its case there", () => {
    expect(tilesAfter("Bubble bath", ["B"])).toEqual([
      ["B", null, "B", "B", null, null],
      ["B", null, null, null],
    ]);
  });

  it("makes a letter not in the phrase a strike, filling no tile", () => {
    const progress = progressAfter("Bubble bath", ["B", "Z"]);

    expect(puzzleForPlayer(PUZZLE, progress)).toMatchObject({
      guesses: [
        { letter: "B", isFound: true },
        { letter: "Z", isFound: false },
      ],
      strikes: 1,
    });
    expect(tilesAfter("Bubble bath", ["B", "Z"])).toEqual(
      tilesAfter("Bubble bath", ["B"]),
    );
  });

  it("ends the puzzle, not solved, at the third strike", () => {
    expect(progressAfter("Bubble bath", ["Q", "Z"])).toMatchObject({
      strikes: 2,
      isSolved: null,
    });
    expect(progressAfter("Bubble bath", ["Q", "B", "Z", "X"])).toEqual({
      guesses: ["Q", "B", "Z", "X"],
      strikes: 3,
      isSolved: false,
    });
  });

  it.each([
    ["no strikes", [], 0],
    ["1 strike", ["Q"], 1],
    ["2 strikes", ["Q", "Z"], 2],
  ])(
    "solves the puzzle when every letter is found, with %s",
    (_, strikeLetters, strikes) => {
      const letters = ["B", "U", "L", "E", "A", "T", "H"];

      expect(progressAfter("Bubble bath", letters.slice(0, -1))).toMatchObject({
        isSolved: null,
      });
      expect(
        progressAfter("Bubble bath", [...strikeLetters, ...letters]),
      ).toEqual({
        guesses: [...strikeLetters, ...letters],
        strikes,
        isSolved: true,
      });
    },
  );

  it("never strikes a one-word phrase for a space", () => {
    expect(
      progressAfter("Moonlight", ["M", "O", "N", "L", "I", "G", "H", "T"]),
    ).toMatchObject({ strikes: 0, isSolved: true });
  });

  it("solves a phrase with an apostrophe, a hyphen and a comma once every letter is found", () => {
    const letters = ["D", "O", "N", "T", "R", "C", "K", "A", "B", "Y", "E"];

    expect(progressAfter("Don't rock-a-bye, baby!", letters)).toMatchObject({
      strikes: 0,
      isSolved: true,
    });
  });

  it.each([
    ["a found letter guessed again", "B"],
    ["a found letter guessed again in lowercase", "b"],
    ["a strike guessed again", "Z"],
  ])("changes nothing for %s", (_, letter) => {
    const progress = progressAfter("Bubble bath", ["B", "Z"]);

    expect(progressAfterGuess("Bubble bath", progress, letter)).toBe(progress);
  });

  it.each([
    ["solved", ["B", "U", "L", "E", "A", "T", "H"]],
    ["lost at the third strike, so there's never a fourth", ["Q", "Z", "X"]],
  ])("changes nothing once the puzzle has ended, %s", (_, letters) => {
    const progress = progressAfter("Bubble bath", letters);

    expect(progressAfterGuess("Bubble bath", progress, "J")).toBe(progress);
  });

  it("takes a letter guessed in lowercase as its capital", () => {
    expect(progressAfter("Bubble bath", ["b", "t"])).toEqual(
      progressAfter("Bubble bath", ["B", "T"]),
    );
  });
});
