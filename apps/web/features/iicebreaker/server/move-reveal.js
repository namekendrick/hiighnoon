"use server";

import { prisma } from "@workspace/database";
import { REVEAL_COLUMNS } from "@workspace/database/queries/iicebreaker";
import { publish } from "@workspace/realtime/server";

import { REVEAL_MOVES, revealAfter } from "@/features/iicebreaker/lib/reveal";
import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { roomChannel } from "@/features/iicebreaker/lib/room-events";
import {
  ROOM_NOT_FOUND,
  roomRefusal,
} from "@/features/iicebreaker/lib/room-refusal";
import { revealMoveSchema } from "@/features/iicebreaker/schemas/reveal-move";
import { roomReply } from "@/features/iicebreaker/server/replies";
import { guardAction } from "@/features/players/server/current-player";
import { failureReply, invalidFields } from "@/lib/action-response";

/**
 * @typedef {import("@workspace/database").Prisma.TransactionClient} TransactionClient
 */

/**
 * Makes `move` on the reveal in the room with `code`, acting from the
 * reveal's `version`, and returns the room as the acting player now sees it. A
 * move from a version that has passed changes nothing, and replies with the
 * room as it is.
 *
 * @param {unknown} code The room's code.
 * @param {unknown} move The move's name in `REVEAL_MOVES`.
 * @param {unknown} version The reveal's version the move acts from.
 */
export async function moveReveal(code, move, version) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  const validatedMove = revealMoveSchema.safeParse(move);
  if (!validatedMove.success) return invalidFields(validatedMove.error);
  const rule = REVEAL_MOVES[validatedMove.data];

  /** @type {string | undefined} */
  let roomId;
  try {
    const outcome = await prisma.$transaction(async (tx) => {
      // Moves in one room wait here for each other, so each acts on the
      // version the one before it left, and a double click or a second tab
      // can't skip an answer.
      const [locked] = await tx.$queryRaw`
        SELECT "id" FROM "IicebreakerRoom" WHERE "code" = ${roomCode} FOR UPDATE`;
      roomId = locked?.id;

      const room = locked
        ? await tx.iicebreakerRoom.findUnique({
            where: { id: locked.id },
            select: {
              closesAt: true,
              creatorId: true,
              ...REVEAL_COLUMNS,
              places: {
                orderBy: [{ joinedAt: "asc" }, { playerId: "asc" }],
                select: {
                  player: { select: { id: true } },
                  answer: { select: { isHidden: true, shownAt: true } },
                },
              },
            },
          })
        : null;
      const moment = new Date();
      const refused = roomRefusal(room, player.id, validatedMove.data, moment);
      if (refused) return { refusal: refused, change: null };

      const after = revealAfter(room, validatedMove.data, {
        playerId: player.id,
        fromVersion: version,
      });
      if (after.change) await writeChange(tx, locked.id, after.change, moment);
      return after;
    });
    if (outcome.refusal) return outcome.refusal;

    if (outcome.change)
      await publish(roomChannel(roomId), {
        name: "reveal",
        data: outcome.change.reveal,
      });

    return await roomReply(
      outcome.change ? rule.moved : "Reveal unchanged",
      roomCode,
      player.id,
    );
  } catch (error) {
    return failureReply(
      rule.failed,
      { room_id: roomId, player_id: player.id },
      error,
    );
  }
}

/**
 * @param {TransactionClient} tx
 * @param {string} roomId
 * @param {import("@/features/iicebreaker/lib/reveal").RevealChange} change
 * @param {Date} moment
 */
async function writeChange(tx, roomId, { room, clearsShown, shows }, moment) {
  // Cleared first, since a start can show an answer shown before.
  if (clearsShown)
    await tx.iicebreakerAnswer.updateMany({
      where: { roomId, shownAt: { not: null } },
      data: { shownAt: null },
    });
  // Its author can leave, taking it with them, without waiting for the room's
  // lock. Updating no answer then leaves the reveal showing it gone.
  if (shows)
    await tx.iicebreakerAnswer.updateMany({
      where: { roomId, playerId: shows },
      data: { shownAt: moment },
    });
  await tx.iicebreakerRoom.update({ where: { id: roomId }, data: room });
}
