/**
 * @typedef {import("@workspace/database/queries/piicasso").Progress} Progress
 */

/** The number of strikes that ends a puzzle unsolved. */
export const MAX_STRIKES = 3;

const LETTER = /^[A-Za-z]$/;

/** @type {Progress} */
export const NO_PROGRESS = { guesses: [], strikes: 0, isSolved: null };

/**
 * Whether `character` is a letter a player guesses: A to Z, in either case.
 * A phrase's spaces and punctuation are filled in from the start instead.
 *
 * @param {string} character
 * @returns {boolean}
 */
export function isLetter(character) {
  return LETTER.test(character);
}

/**
 * Whether the puzzle has ended for the player, solved or not.
 *
 * @param {Pick<Progress, "isSolved"> | null} progress `null` before their
 *   first guess.
 * @returns {boolean}
 */
export function hasEnded(progress) {
  return progress !== null && progress.isSolved !== null;
}

/**
 * Whether `letter` is in `phrase`, whatever its case there.
 *
 * @param {string} phrase
 * @param {string} letter In uppercase.
 * @returns {boolean}
 */
export function isInPhrase(phrase, letter) {
  return phrase.toUpperCase().includes(letter);
}

/**
 * The player's progress after they guess `letter` in the puzzle with
 * `phrase`. A letter already guessed, and any guess once the puzzle has ended,
 * change nothing: `progress` itself comes back.
 *
 * @param {string} phrase
 * @param {Progress} progress
 * @param {string} letter One letter, A to Z, in either case.
 * @returns {Progress}
 */
export function progressAfterGuess(phrase, progress, letter) {
  const guess = letter.toUpperCase();
  if (hasEnded(progress) || progress.guesses.includes(guess)) return progress;

  const guesses = [...progress.guesses, guess];
  if (!isInPhrase(phrase, guess)) {
    const strikes = progress.strikes + 1;
    return { guesses, strikes, isSolved: strikes < MAX_STRIKES ? null : false };
  }
  const isSolved = [...phrase.toUpperCase()]
    .filter(isLetter)
    .every((each) => guesses.includes(each));
  return { guesses, strikes: progress.strikes, isSolved: isSolved || null };
}
