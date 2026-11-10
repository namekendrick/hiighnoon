"use server";

import { prisma } from "@workspace/database";
import { findRoomByCode } from "@workspace/database/queries/iicebreaker";
import { publish } from "@workspace/realtime/server";

import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { roomChannel } from "@/features/iicebreaker/lib/room-events";
import {
  ROOM_NOT_FOUND,
  roomRefusal,
} from "@/features/iicebreaker/lib/room-refusal";
import { roomReply } from "@/features/iicebreaker/server/replies";
import { guardAction } from "@/features/players/server/current-player";
import { failureReply } from "@/lib/action-response";

const ANSWER_GONE = { status: 404, message: "That answer has gone." };

/**
 * Hides the answer `authorId` gave in the room with `code` from everyone but
 * its author and the room's creator, and returns the room as the acting player
 * now sees it. Only the room's creator may, in an open or a closed room.
 *
 * @param {unknown} code The room's code.
 * @param {unknown} authorId The answer's author.
 */
export async function hideAnswer(code, authorId) {
  return changeHiding(code, authorId, true);
}

/**
 * Makes the answer `authorId` gave in the room with `code` readable by the
 * room again, and returns the room as the acting player now sees it. Only the
 * room's creator may, in an open or a closed room.
 *
 * @param {unknown} code The room's code.
 * @param {unknown} authorId The answer's author.
 */
export async function unhideAnswer(code, authorId) {
  return changeHiding(code, authorId, false);
}

/**
 * An answer that's already as asked is left as it is, and nothing is
 * published.
 *
 * @param {unknown} code
 * @param {unknown} authorId
 * @param {boolean} isHidden Whether to hide the answer or unhide it.
 */
async function changeHiding(code, authorId, isHidden) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  /** @type {string | undefined} */
  let roomId;
  try {
    const room = await findRoomByCode(roomCode);
    roomId = room?.id;
    const hidingRefusal = roomRefusal(
      room,
      player.id,
      isHidden ? "hide" : "unhide",
      new Date(),
    );
    if (hidingRefusal) return hidingRefusal;

    const authorPlace = room.places.find(
      (place) => place.player.id === authorId && place.answer !== null,
    );
    if (!authorPlace) return ANSWER_GONE;

    if (authorPlace.answer.isHidden !== isHidden) {
      const { count } = await prisma.iicebreakerAnswer.updateMany({
        where: { roomId: room.id, playerId: authorPlace.player.id },
        data: { isHidden },
      });
      // Its author can leave, taking it with them, after the room was read.
      if (count === 0) return ANSWER_GONE;

      await publish(roomChannel(room.id), {
        name: isHidden ? "hidden" : "unhidden",
        data: { playerId: authorPlace.player.id },
      });
    }

    return await roomReply(
      isHidden ? "Answer hidden" : "Answer unhidden",
      roomCode,
      player.id,
    );
  } catch (error) {
    return failureReply(
      isHidden ? "Hiding an answer failed" : "Unhiding an answer failed",
      { room_id: roomId, player_id: player.id },
      error,
    );
  }
}
