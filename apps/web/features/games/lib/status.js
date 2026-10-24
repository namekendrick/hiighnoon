/**
 * @typedef {object} Chip
 * @property {string} label
 * @property {import("react").ReactNode} [icon]
 * @property {"default" | "inverse"} [variant]
 */

/** @type {Chip} */
const COMING_SOON = { label: "Coming soon", variant: "inverse" };

/**
 * @param {import("@/features/games/lib/registry").Game} game
 * @returns {Chip[]}
 */
export function statusFor(game) {
  return game.live ? [] : [COMING_SOON];
}
