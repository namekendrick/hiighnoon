import { describe, expect, it } from "vitest";

import { puzzleForPlayer } from "./puzzle-for-player";

// As read, with the phrase and every painting's artist and style.
const PUZZLE = {
  id: "puzzle-3",
  date: "2026-11-07",
  phrase: "Don't rock-a-bye, baby!",
  paintings: [
    {
      imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/1.webp",
      artist: "Jackson Pollock",
      style: "Abstract expressionism",
    },
    {
      imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/2.webp",
      artist: "Pablo Picasso",
      style: "Cubism",
    },
    {
      imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/3.webp",
      artist: "Piet Mondrian",
      style: "De Stijl",
    },
  ],
};

const BLANK = { kind: "tile", letter: null, isMissed: false };

/**
 * @param {string} mark
 */
const punctuation = (mark) => ({ kind: "punctuation", mark });

/**
 * @param {string} letter
 */
const found = (letter) => ({ kind: "tile", letter, isMissed: false });

/**
 * @param {string} letter
 */
const missed = (letter) => ({ kind: "tile", letter, isMissed: true });

// As stored, after the player found B and O and struck on Z.
const UNDER_WAY = { guesses: ["B", "Z", "O"], strikes: 1, isSolved: null };

describe("puzzleForPlayer, before any guess", () => {
  it("gives the puzzle's id and its number", () => {
    expect(puzzleForPlayer(PUZZLE, null)).toMatchObject({
      id: "puzzle-3",
      number: 3,
    });
  });

  it("gives each word of the phrase a blank tile for every letter, with its punctuation as written", () => {
    expect(puzzleForPlayer(PUZZLE, null).words).toEqual([
      [BLANK, BLANK, BLANK, punctuation("'"), BLANK],
      [
        BLANK,
        BLANK,
        BLANK,
        BLANK,
        punctuation("-"),
        BLANK,
        punctuation("-"),
        BLANK,
        BLANK,
        BLANK,
        punctuation(","),
      ],
      [BLANK, BLANK, BLANK, BLANK, punctuation("!")],
    ]);
  });

  it.each([
    ["a one-word phrase", "Moonlight", [Array(9).fill(BLANK)]],
    [
      "a curly apostrophe and a full stop",
      "Surf’s up.",
      [
        [BLANK, BLANK, BLANK, BLANK, punctuation("’"), BLANK],
        [BLANK, BLANK, punctuation(".")],
      ],
    ],
    [
      "an ampersand and a question mark",
      "Salt & pepper?",
      [
        [BLANK, BLANK, BLANK, BLANK],
        [punctuation("&")],
        [BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, punctuation("?")],
      ],
    ],
  ])("gives %s its shape", (_, phrase, words) => {
    expect(puzzleForPlayer({ ...PUZZLE, phrase }, null).words).toEqual(words);
  });

  it("gives the paintings' image URLs, in order, without their artists or styles", () => {
    expect(puzzleForPlayer(PUZZLE, null).paintings).toEqual([
      { imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/1.webp" },
      { imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/2.webp" },
      { imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/3.webp" },
    ]);
  });

  it("has no letters guessed and no strikes, and is under way", () => {
    expect(puzzleForPlayer(PUZZLE, null)).toMatchObject({
      guesses: [],
      strikes: 0,
      isUnderWay: true,
    });
  });

  it("serialised, holds neither the phrase nor any of its letters", () => {
    const serialised = JSON.stringify(puzzleForPlayer(PUZZLE, null));
    // Words of the same lengths and punctuation, sharing no letter with the
    // phrase: a puzzle that serialises the same can't hold any of its letters.
    const withOtherLetters = JSON.stringify(
      puzzleForPlayer({ ...PUZZLE, phrase: "Qzx'w vjqm-q-vqj, zqxw!" }, null),
    );

    expect(serialised).not.toContain(PUZZLE.phrase);
    expect(serialised).toBe(withOtherLetters);
  });
});

describe("puzzleForPlayer, while it's under way", () => {
  it("fills every tile of each letter found, and leaves the rest blank, with punctuation as written", () => {
    expect(puzzleForPlayer(PUZZLE, UNDER_WAY).words).toEqual([
      [BLANK, found("O"), BLANK, punctuation("'"), BLANK],
      [
        BLANK,
        found("O"),
        BLANK,
        BLANK,
        punctuation("-"),
        BLANK,
        punctuation("-"),
        found("B"),
        BLANK,
        BLANK,
        punctuation(","),
      ],
      [found("B"), BLANK, found("B"), BLANK, punctuation("!")],
    ]);
  });

  it("gives the letters guessed, in order, each found or a strike, and the strikes", () => {
    expect(puzzleForPlayer(PUZZLE, UNDER_WAY)).toMatchObject({
      guesses: [
        { letter: "B", isFound: true },
        { letter: "Z", isFound: false },
        { letter: "O", isFound: true },
      ],
      strikes: 1,
      isUnderWay: true,
    });
  });

  it("gives neither the phrase, nor a result, nor any artist or style", () => {
    const viewed = puzzleForPlayer(PUZZLE, UNDER_WAY);

    expect(viewed).not.toHaveProperty("phrase");
    expect(viewed).not.toHaveProperty("result");
    expect(viewed.paintings).toEqual([
      { imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/1.webp" },
      { imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/2.webp" },
      { imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/3.webp" },
    ]);
  });

  it("serialised, holds neither the phrase nor a letter the player hasn't found", () => {
    const serialised = JSON.stringify(puzzleForPlayer(PUZZLE, UNDER_WAY));
    // The phrase with every letter the player hasn't found swapped for one
    // that's neither in it nor guessed: a puzzle that serialises the same
    // can't hold any of the letters swapped.
    const withOtherLetters = JSON.stringify(
      puzzleForPlayer(
        { ...PUZZLE, phrase: "Qox'w vojx-f-bgh, bfbg!" },
        UNDER_WAY,
      ),
    );

    expect(serialised).not.toContain(PUZZLE.phrase);
    expect(serialised).toBe(withOtherLetters);
  });
});

describe("puzzleForPlayer, once it has ended", () => {
  const LOST = {
    guesses: ["B", "Z", "O", "Q", "X"],
    strikes: 3,
    isSolved: false,
  };
  const SOLVED = {
    guesses: ["D", "O", "N", "T", "R", "C", "K", "Z", "A", "B", "Y", "E"],
    strikes: 1,
    isSolved: true,
  };

  it("gives every tile its letter, marking the ones the player missed", () => {
    expect(puzzleForPlayer(PUZZLE, LOST).words).toEqual([
      [missed("D"), found("O"), missed("N"), punctuation("'"), missed("T")],
      [
        missed("R"),
        found("O"),
        missed("C"),
        missed("K"),
        punctuation("-"),
        missed("A"),
        punctuation("-"),
        found("B"),
        missed("Y"),
        missed("E"),
        punctuation(","),
      ],
      [found("B"), missed("A"), found("B"), missed("Y"), punctuation("!")],
    ]);
  });

  it("marks no tile missed once the player has solved it", () => {
    const tiles = puzzleForPlayer(PUZZLE, SOLVED)
      .words.flat()
      .filter((cell) => cell.kind === "tile");

    expect(tiles).toHaveLength(16);
    expect(tiles.filter((tile) => tile.isMissed)).toEqual([]);
  });

  it("gives the phrase as written, and each painting's artist and style", () => {
    expect(puzzleForPlayer(PUZZLE, LOST)).toMatchObject({
      phrase: "Don't rock-a-bye, baby!",
      paintings: [
        {
          imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/1.webp",
          artist: "Jackson Pollock",
          style: "Abstract expressionism",
        },
        {
          imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/2.webp",
          artist: "Pablo Picasso",
          style: "Cubism",
        },
        {
          imageUrl: "https://k3x9.public.blob.vercel-storage.com/p/3.webp",
          artist: "Piet Mondrian",
          style: "De Stijl",
        },
      ],
    });
  });

  it.each([
    ["not solved", LOST, { isSolved: false, strikes: 3 }],
    ["solved with 1 strike", SOLVED, { isSolved: true, strikes: 1 }],
  ])(
    "gives the result, %s, and is no longer under way",
    (_, progress, result) => {
      expect(puzzleForPlayer(PUZZLE, progress)).toMatchObject({
        result,
        isUnderWay: false,
      });
    },
  );
});
