import "server-only";

import { iicebreakerStep } from "@/features/iicebreaker/server/merge-step";
import { piicassoStep } from "@/features/piicasso/server/merge-step";
import { mergedDisplayName } from "@/features/players/lib/merged-display-name";

/**
 * @typedef {import("@/features/players/server/merge-guest").MergeStep} MergeStep
 */

/** @type {MergeStep} */
const displayNameStep = {
  name: "display-name",
  async merge({ tx, guestId, playerId }) {
    const guest = await tx.user.findUniqueOrThrow({
      where: { id: guestId },
      select: { displayName: true },
    });
    const player = await tx.user.findUniqueOrThrow({
      where: { id: playerId },
      select: { displayName: true },
    });
    const displayName = mergedDisplayName({
      guestName: guest.displayName,
      playerName: player.displayName,
    });
    if (displayName !== player.displayName)
      await tx.user.update({ where: { id: playerId }, data: { displayName } });
  },
};

/**
 * Every merge step, in the order they run, the hub's own first. A feature that
 * keeps data for a player adds its step here. Nothing registers itself on
 * import, so no step can be skipped because its module wasn't loaded, and the
 * list stays apart from the game registry, which ships to the browser.
 *
 * @type {MergeStep[]}
 */
export const MERGE_STEPS = [displayNameStep, iicebreakerStep, piicassoStep];
