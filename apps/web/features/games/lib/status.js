/**
 * @typedef {object} Chip
 * @property {string} label
 * @property {"check"} [icon] The icon before the label, by name, which the card
 *   draws, so a game's chips stay plain data.
 * @property {"default" | "inverse"} [variant]
 */

/**
 * @typedef {object} CardStatus
 * @property {Chip[]} chips
 * @property {string} href
 */

/** @type {Chip} */
const COMING_SOON = { label: "Coming soon", variant: "inverse" };

/**
 * What a game gives counts only once it's live, so an unfinished game can't
 * send players anywhere but its own path.
 *
 * @param {import("@/features/games/lib/registry").Game} game
 * @param {CardStatus} [given] The card status the game gives.
 * @returns {CardStatus}
 */
export function statusFor(game, given) {
  if (!game.live) return { chips: [COMING_SOON], href: game.path };
  return given ?? { chips: [], href: game.path };
}
