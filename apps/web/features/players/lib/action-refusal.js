/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 * @typedef {{ status: 401 | 428, message: string }} ActionRefusal
 */

/**
 * The refusal a server action returns as-is instead of acting for `player`,
 * or `null` when it may act. A 428 asks the player to pick a display name and
 * try again.
 *
 * @param {Player | null} player
 * @param {{ requireDisplayName?: boolean }} [requirement]
 * @returns {ActionRefusal | null}
 */
export function refusalFor(player, { requireDisplayName = false } = {}) {
  if (!player)
    return {
      status: 401,
      message: "We couldn't set you up as a player. Please try again later.",
    };
  if (requireDisplayName && !player.displayName)
    return { status: 428, message: "Pick a display name first." };
  return null;
}

/**
 * @param {{ status: number } | undefined} response
 * @returns {boolean}
 */
export function isDisplayNameRefusal(response) {
  return response?.status === 428;
}
