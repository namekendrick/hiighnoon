import "server-only";

import { planMerge } from "@/features/piicasso/lib/merge-plan";

/**
 * @typedef {import("@workspace/database").Prisma.TransactionClient} TransactionClient
 * @typedef {import("@/features/players/server/merge-guest").MergeStep} MergeStep
 */

/**
 * @param {TransactionClient} tx
 * @param {import("@workspace/database").Prisma.PiicassoProgressWhereInput} where
 * @returns {Promise<import("@/features/piicasso/lib/merge-plan").PuzzleProgress[]>}
 */
function readProgress(tx, where) {
  return tx.piicassoProgress.findMany({
    where,
    select: { puzzleId: true, isSolved: true },
  });
}

/** @type {MergeStep} */
export const piicassoStep = {
  name: "piicasso",
  async merge({ tx, guestId, playerId }) {
    // A guess on the progress the plan is made from waits here until the
    // merge commits. Otherwise it could end a puzzle between the plan and its
    // writes, and the merge would drop that result.
    await tx.$queryRaw`
      SELECT 1 FROM "PiicassoProgress"
      WHERE "playerId" = ${guestId}
        OR ("playerId" = ${playerId} AND "puzzleId" IN (
          SELECT "puzzleId" FROM "PiicassoProgress" WHERE "playerId" = ${guestId}))
      FOR UPDATE`;
    const guestProgress = await readProgress(tx, { playerId: guestId });
    const plan = planMerge({
      guestProgress,
      playerProgress: await readProgress(tx, {
        playerId,
        puzzleId: { in: guestProgress.map(({ puzzleId }) => puzzleId) },
      }),
    });

    // Progress is keyed by puzzle and player, so the registered player's
    // progress gives way before the guest's moves onto its puzzle.
    if (plan.deletePlayerProgress.length > 0)
      await tx.piicassoProgress.deleteMany({
        where: { playerId, puzzleId: { in: plan.deletePlayerProgress } },
      });
    if (plan.deleteGuestProgress.length > 0)
      await tx.piicassoProgress.deleteMany({
        where: {
          playerId: guestId,
          puzzleId: { in: plan.deleteGuestProgress },
        },
      });
    if (plan.moveGuestProgress.length > 0)
      await tx.piicassoProgress.updateMany({
        where: { playerId: guestId, puzzleId: { in: plan.moveGuestProgress } },
        data: { playerId },
      });
  },
};
