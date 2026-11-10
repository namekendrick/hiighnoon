import { isLetter } from "@/features/piicasso/lib/guessing";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} ViewedPuzzle
 */

/**
 * @typedef {object} KeyPress
 * @property {string} key As a keyboard event names it, such as "t", "T" or
 *   "Enter".
 * @property {boolean} [ctrlKey]
 * @property {boolean} [metaKey]
 * @property {boolean} [altKey]
 * @property {boolean} [repeat] Whether it repeats a key held down.
 */

/**
 * Picks `letter`, or clears the pick when it's `null`, or guesses the picked
 * letter.
 *
 * @typedef {{ kind: "pick", letter: string | null } | { kind: "guess" }} KeyAction
 */

/**
 * What a key pressed on the player's own keyboard does, given the letter
 * they've picked. A key that does nothing comes back `null`, for the browser
 * to handle as it would anywhere else.
 *
 * @param {KeyPress} press
 * @param {ViewedPuzzle} puzzle As the player sees it.
 * @param {string | null} picked
 * @returns {KeyAction | null}
 */
export function actionForKeyPress(
  { key, ctrlKey, metaKey, altKey, repeat },
  puzzle,
  picked,
) {
  if (ctrlKey || metaKey || altKey || repeat || !puzzle.isUnderWay) return null;
  if (key === "Enter") return picked ? { kind: "guess" } : null;
  if (key === "Escape" || key === "Backspace")
    return picked ? { kind: "pick", letter: null } : null;
  if (!isLetter(key)) return null;

  const letter = key.toUpperCase();
  return puzzle.guesses.some((guess) => guess.letter === letter)
    ? null
    : { kind: "pick", letter };
}
