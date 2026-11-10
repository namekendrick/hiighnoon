import { PIICASSO } from "@/features/piicasso/lib/game";
import { describeResult } from "@/features/piicasso/lib/result";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").EndedPuzzle} EndedPuzzle
 */

/**
 * A shareable result holds nothing of the phrase, so it spoils nothing.
 *
 * @param {EndedPuzzle} puzzle
 * @param {string} hubUrl
 * @returns {string} Such as "piicasso #42 · solved with 1 strike", then the
 *   URL on a line of its own.
 */
export function shareableResult({ number, result }, hubUrl) {
  return `${PIICASSO.name} #${number} · ${describeResult(result).toLowerCase()}\n${hubUrl}`;
}
