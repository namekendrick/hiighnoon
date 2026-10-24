import "server-only";

import { prisma } from "@workspace/database";

import {
  MergeStepError,
  mergeGuest,
} from "@/features/players/server/merge-guest";
import { MERGE_STEPS } from "@/features/players/server/merge-steps";

/**
 * Runs `mergeGuest` with every merge step in a Prisma transaction, and reports
 * a failure, which leaves both players as they were.
 *
 * @param {{ guestId: string, playerId: string }} players
 * @returns {Promise<{ status: 500, message: string } | null>} The refusal the
 *   action returns as-is when the merge fails.
 */
export async function mergeGuestInDatabase(players) {
  try {
    await mergeGuest(players, {
      steps: MERGE_STEPS,
      transaction: (work) => prisma.$transaction(work),
    });
    return null;
  } catch (error) {
    console.error("Merging a guest into a registered player failed", {
      guest_id: players.guestId,
      player_id: players.playerId,
      merge_step: error instanceof MergeStepError ? error.step : null,
      error_message: error?.message,
    });
    return { status: 500, message: "Something went wrong." };
  }
}
