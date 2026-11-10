/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").Result} Result
 */

/**
 * @param {Result} result
 * @returns {string} Such as "Solved with 1 strike" or "Not solved".
 */
export function describeResult({ isSolved, strikes }) {
  if (!isSolved) return "Not solved";
  if (strikes === 0) return "Solved with no strikes";
  return `Solved with ${strikes} ${strikes === 1 ? "strike" : "strikes"}`;
}
