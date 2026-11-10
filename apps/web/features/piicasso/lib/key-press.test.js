import { describe, expect, it } from "vitest";

import { NO_PROGRESS, progressAfterGuess } from "./guessing";
import { actionForKeyPress } from "./key-press";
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
 * The puzzle as the player sees it after guessing each of `letters` in turn.
 *
 * @param {string[]} letters
 */
const puzzleAfter = (letters) =>
  puzzleForPlayer(
    PUZZLE,
    letters.reduce(
      (progress, letter) => progressAfterGuess(PUZZLE.phrase, progress, letter),
      NO_PROGRESS,
    ),
  );

// B is found and Z is a strike.
const UNDER_WAY = puzzleAfter(["B", "Z"]);

describe("actionForKeyPress", () => {
  it.each(["t", "T"])("picks the letter of a letter key typed as %s", (key) => {
    expect(actionForKeyPress({ key }, UNDER_WAY, null)).toEqual({
      kind: "pick",
      letter: "T",
    });
  });

  it.each([
    ["moves the pick from another letter", "H"],
    ["keeps the pick on a letter typed again", "T"],
  ])("%s", (_, picked) => {
    expect(actionForKeyPress({ key: "t" }, UNDER_WAY, picked)).toEqual({
      kind: "pick",
      letter: "T",
    });
  });

  it.each([
    ["found", "b"],
    ["a strike", "Z"],
  ])(
    "can't pick a letter guessed already, %s, which leaves the pick",
    (_, key) => {
      expect(actionForKeyPress({ key }, UNDER_WAY, "T")).toBeNull();
    },
  );

  it("guesses the picked letter on Enter", () => {
    expect(actionForKeyPress({ key: "Enter" }, UNDER_WAY, "T")).toEqual({
      kind: "guess",
    });
  });

  it.each(["Escape", "Backspace"])("clears the pick on %s", (key) => {
    expect(actionForKeyPress({ key }, UNDER_WAY, "T")).toEqual({
      kind: "pick",
      letter: null,
    });
  });

  it.each(["Enter", "Escape", "Backspace"])(
    "does nothing on %s without a pick",
    (key) => {
      expect(actionForKeyPress({ key }, UNDER_WAY, null)).toBeNull();
    },
  );

  it.each([
    ["Cmd", { metaKey: true }],
    ["Ctrl", { ctrlKey: true }],
    ["Alt", { altKey: true }],
  ])(
    "does nothing for a key typed with %s held, so the browser's shortcuts keep working",
    (_, modifier) => {
      const keys = ["r", "Enter", "Escape", "Backspace"];

      expect(
        keys.map((key) =>
          actionForKeyPress({ key, ...modifier }, UNDER_WAY, "T"),
        ),
      ).toEqual([null, null, null, null]);
    },
  );

  it("acts once for a key held down, whose repeats do nothing", () => {
    const keys = ["r", "Enter", "Escape", "Backspace"];

    expect(
      keys.map((key) =>
        actionForKeyPress({ key, repeat: true }, UNDER_WAY, "T"),
      ),
    ).toEqual([null, null, null, null]);
  });

  it.each(["1", " ", "é", "'", "Tab", "ArrowLeft", "Delete", "Shift", "F5"])(
    "does nothing for any other key, such as %j",
    (key) => {
      expect(actionForKeyPress({ key }, UNDER_WAY, "T")).toBeNull();
    },
  );

  it.each([
    ["solved", ["B", "U", "L", "E", "A", "T", "H"]],
    ["not solved", ["Q", "Z", "X"]],
  ])("does nothing once the puzzle has ended, %s", (_, letters) => {
    const keys = ["j", "Enter", "Escape", "Backspace"];

    expect(
      keys.map((key) => actionForKeyPress({ key }, puzzleAfter(letters), "J")),
    ).toEqual([null, null, null, null]);
  });
});
