import { MAX_STRIKES } from "@/features/piicasso/lib/guessing";
import { describeResult } from "@/features/piicasso/lib/result";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} ViewedPuzzle
 */

const CLOSING_MARK = /[.?!]$/;

/**
 * What a screen reader announces once the player has guessed `letter`: how
 * many times it's in the phrase, the strikes so far, or the result.
 *
 * @param {ViewedPuzzle} puzzle As the player sees it after the guess.
 * @param {string} letter In uppercase.
 * @returns {string}
 */
export function describeGuess(puzzle, letter) {
  if (puzzle.result?.isSolved) return `${describeResult(puzzle.result)}.`;
  if (puzzle.result) {
    const phrase = CLOSING_MARK.test(puzzle.phrase)
      ? puzzle.phrase
      : `${puzzle.phrase}.`;
    return `Not solved. The phrase was ${phrase}`;
  }

  const times = puzzle.words
    .flat()
    .filter((cell) => cell.kind === "tile" && cell.letter === letter).length;
  if (times === 0)
    return `${letter} isn't in the phrase. ${puzzle.strikes} of ${MAX_STRIKES} strikes.`;
  return `${letter} is in the phrase, ${times === 1 ? "once" : `${times} times`}.`;
}
