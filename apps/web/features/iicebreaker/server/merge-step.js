import "server-only";

import { planMerge } from "@/features/iicebreaker/lib/merge-plan";

/**
 * @typedef {import("@workspace/database").Prisma.TransactionClient} TransactionClient
 * @typedef {import("@/features/players/server/merge-guest").MergeStep} MergeStep
 */

/**
 * @param {TransactionClient} tx
 * @param {import("@workspace/database").Prisma.IicebreakerPlaceWhereInput} where
 * @returns {Promise<import("@/features/iicebreaker/lib/merge-plan").Place[]>}
 */
async function readPlaces(tx, where) {
  const places = await tx.iicebreakerPlace.findMany({
    where,
    select: { roomId: true, answer: { select: { playerId: true } } },
  });
  return places.map(({ roomId, answer }) => ({
    roomId,
    hasAnswered: answer !== null,
  }));
}

/** @type {MergeStep} */
export const iicebreakerStep = {
  name: "iicebreaker",
  async merge({ tx, guestId, playerId }) {
    const guestPlaces = await readPlaces(tx, { playerId: guestId });
    const playerPlaces = await readPlaces(tx, {
      playerId,
      roomId: { in: guestPlaces.map(({ roomId }) => roomId) },
    });
    const createdRooms = await tx.iicebreakerRoom.findMany({
      where: { creatorId: guestId },
      select: { id: true },
    });
    const plan = planMerge({
      guestPlaces,
      playerPlaces,
      createdRoomIds: createdRooms.map(({ id }) => id),
    });

    /** @param {string[]} roomIds */
    const guestRowsIn = (roomIds) => ({
      playerId: guestId,
      roomId: { in: roomIds },
    });
    // Deleting a place deletes its answer, so the guest's answers are dealt
    // with before their places are deleted. Moving a place moves its answer
    // with it, through the answer's foreign key, which cascades updates.
    if (plan.deleteAnswers.length > 0)
      await tx.iicebreakerAnswer.deleteMany({
        where: guestRowsIn(plan.deleteAnswers),
      });
    if (plan.moveAnswers.length > 0)
      await tx.iicebreakerAnswer.updateMany({
        where: guestRowsIn(plan.moveAnswers),
        data: { playerId },
      });
    if (plan.deletePlaces.length > 0)
      await tx.iicebreakerPlace.deleteMany({
        where: guestRowsIn(plan.deletePlaces),
      });
    if (plan.movePlaces.length > 0)
      await tx.iicebreakerPlace.updateMany({
        where: guestRowsIn(plan.movePlaces),
        data: { playerId },
      });
    if (plan.changeCreators.length > 0)
      await tx.iicebreakerRoom.updateMany({
        where: { id: { in: plan.changeCreators } },
        data: { creatorId: playerId },
      });
  },
};
