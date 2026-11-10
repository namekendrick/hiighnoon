import {
  NO_PROGRESS,
  hasEnded,
  isInPhrase,
  isLetter,
} from "@/features/piicasso/lib/guessing";
import { puzzleNumberOf } from "@/features/piicasso/lib/puzzle-number";

/**
 * @typedef {object} Tile
 * @property {"tile"} kind
 * @property {string | null} letter In uppercase once the player has found it,
 *   or once the puzzle has ended, and `null` while it's blank.
 * @property {boolean} isMissed Whether the puzzle ended without the player
 *   finding it.
 */

/**
 * @typedef {object} Punctuation
 * @property {"punctuation"} kind
 * @property {string} mark As written in the phrase.
 */

/** @typedef {Tile | Punctuation} Cell */

/**
 * @typedef {object} Result
 * @property {boolean} isSolved
 * @property {number} strikes
 */

/**
 * The puzzle as a browser gets it. While it's under way, it holds no letter
 * the player hasn't found, and neither the phrase nor any artist or style.
 *
 * @typedef {object} ViewedPuzzle
 * @property {string} id
 * @property {number} number
 * @property {{ imageUrl: string, artist?: string, style?: string }[]} paintings
 *   In order, each with its artist and style once the puzzle has ended.
 * @property {Cell[][]} words The phrase's words, in order, each its cells in
 *   order.
 * @property {{ letter: string, isFound: boolean }[]} guesses The letters
 *   guessed, in order and in uppercase, each found or a strike.
 * @property {number} strikes
 * @property {boolean} isUnderWay
 * @property {string} [phrase] As written, once the puzzle has ended.
 * @property {Result} [result] Once the puzzle has ended.
 */

/** @typedef {ViewedPuzzle & { phrase: string, result: Result }} EndedPuzzle */

/**
 * The puzzle as its player sees it. It decides what a browser gets from a
 * puzzle, so a puzzle as read reaches a browser only through it.
 *
 * @param {import("@workspace/database/queries/piicasso").Puzzle} puzzle As read.
 * @param {import("@workspace/database/queries/piicasso").Progress | null} progress
 *   The player's, or `null` before their first guess.
 * @returns {ViewedPuzzle}
 */
export function puzzleForPlayer(puzzle, progress) {
  const { guesses, strikes, isSolved } = progress ?? NO_PROGRESS;
  const ended = hasEnded(progress);
  const viewed = {
    id: puzzle.id,
    number: puzzleNumberOf(puzzle.date),
    paintings: puzzle.paintings.map(({ imageUrl, artist, style }) =>
      ended ? { imageUrl, artist, style } : { imageUrl },
    ),
    words: puzzle.phrase
      .split(" ")
      .map((word) =>
        [...word].map((character) => cellFor(character, guesses, ended)),
      ),
    guesses: guesses.map((letter) => ({
      letter,
      isFound: isInPhrase(puzzle.phrase, letter),
    })),
    strikes,
    isUnderWay: !ended,
  };
  return ended
    ? { ...viewed, phrase: puzzle.phrase, result: { isSolved, strikes } }
    : viewed;
}

/**
 * @param {string} character One character of the phrase, other than a space.
 * @param {string[]} guesses The letters guessed, in uppercase.
 * @param {boolean} ended Whether the puzzle has ended.
 * @returns {Cell}
 */
function cellFor(character, guesses, ended) {
  if (!isLetter(character)) return { kind: "punctuation", mark: character };

  const letter = character.toUpperCase();
  const isFound = guesses.includes(letter);
  return {
    kind: "tile",
    letter: isFound || ended ? letter : null,
    isMissed: ended && !isFound,
  };
}
