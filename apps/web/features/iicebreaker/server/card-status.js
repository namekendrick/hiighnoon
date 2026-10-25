import "server-only";

import { findPlayerRooms } from "@workspace/database/queries/iicebreaker";

import { iicebreakerRoute } from "@/constants/routes";
import { cardChip, cardLink } from "@/features/iicebreaker/lib/your-rooms";
import { getTodaysQuestion } from "@/features/iicebreaker/server/todays-question";

/**
 * iicebreaker's game card for `player`, worked out at one moment. A failed
 * read is reported, and the card then shows no chip and opens `/iicebreaker`,
 * so the landing page still renders.
 *
 * @param {import("@/features/players/lib/player-from-session").Player | null} player
 * @returns {Promise<import("@/features/games/lib/status").CardStatus>}
 */
export async function getCardStatus(player) {
  const moment = new Date();
  try {
    const [playerRooms, { question }] = await Promise.all([
      findPlayerRooms(player?.id ?? null, moment),
      getTodaysQuestion(player, moment),
    ]);
    const chip = cardChip(playerRooms, player, question, moment);
    return {
      chips: chip ? [chip] : [],
      href: cardLink(playerRooms, moment),
    };
  } catch (error) {
    console.error("Reading iicebreaker's card status failed", {
      player_id: player?.id ?? null,
      error_message: error?.message,
    });
    return { chips: [], href: iicebreakerRoute };
  }
}
