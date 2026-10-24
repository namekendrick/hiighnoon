import "server-only";

import { prisma } from "@workspace/database";

import { refreshCurrentPlayer } from "@/features/players/server/current-player";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 */

/**
 * Writes `fields` to the acting player's row, then reissues this request's
 * cookie cache so the next request reads them. Returns the 500 the action
 * returns as-is when either step fails, or `null`.
 *
 * @param {Player} player The acting player, from `guardAction`.
 * @param {{ displayName?: string, timeZone?: string }} fields Values already validated.
 * @returns {Promise<{ status: 500, message: string } | null>}
 */
export async function updatePlayer(player, fields) {
  try {
    await prisma.user.update({ where: { id: player.id }, data: fields });
    await refreshCurrentPlayer();
    return null;
  } catch (error) {
    console.error("Player update failed", {
      player_id: player.id,
      fields: Object.keys(fields),
      error_message: error?.message,
    });
    return { status: 500, message: "Something went wrong" };
  }
}
