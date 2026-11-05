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

/**
 * @param {TransactionClient} tx
 * @param {import("@workspace/database").Prisma.IicebreakerRoomWhereInput} where
 * @returns {Promise<string[]>}
 */
async function readRoomIds(tx, where) {
  const rooms = await tx.iicebreakerRoom.findMany({
    where,
    select: { id: true },
  });
  return rooms.map(({ id }) => id);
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
    const plan = planMerge({
      guestPlaces,
      playerPlaces,
      createdRoomIds: await readRoomIds(tx, { creatorId: guestId }),
      hostedRoomIds: await readRoomIds(tx, { hostId: guestId }),
      revealAuthorRoomIds: await readRoomIds(tx, { revealAuthorId: guestId }),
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
    // A reveal can move on between the reads and these writes, changing its
    // host or the answer it shows, so they change only the rooms that still
    // name the guest, and mark an answer shown only where the reveal shows it.
    // Each room's version moves on once, however much of its reveal changes.
    if (plan.changeRevealVersions.length > 0)
      await tx.iicebreakerRoom.updateMany({
        where: {
          id: { in: plan.changeRevealVersions },
          OR: [{ hostId: guestId }, { revealAuthorId: guestId }],
        },
        data: { revealVersion: { increment: 1 } },
      });
    if (plan.changeHosts.length > 0)
      await tx.iicebreakerRoom.updateMany({
        where: { id: { in: plan.changeHosts }, hostId: guestId },
        data: { hostId: playerId },
      });
    if (plan.changeRevealAuthors.length > 0) {
      await tx.iicebreakerRoom.updateMany({
        where: {
          id: { in: plan.changeRevealAuthors },
          revealAuthorId: guestId,
        },
        data: { revealAuthorId: playerId },
      });
      await tx.iicebreakerAnswer.updateMany({
        where: {
          playerId,
          roomId: { in: plan.changeRevealAuthors },
          shownAt: null,
          place: { room: { revealAuthorId: playerId } },
        },
        data: { shownAt: new Date() },
      });
    }
  },
};
