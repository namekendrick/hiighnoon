"use server";

import { prisma } from "@workspace/database";
import { findRoomByCode } from "@workspace/database/queries/iicebreaker";
import { publish } from "@workspace/realtime/server";

import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { roomChannel } from "@/features/iicebreaker/lib/room-events";
import {
  NOT_IN_ROOM,
  ROOM_NOT_FOUND,
  roomRefusal,
} from "@/features/iicebreaker/lib/room-refusal";
import { roomReply } from "@/features/iicebreaker/server/replies";
import { revalidateYourRooms } from "@/features/iicebreaker/server/revalidate-your-rooms";
import { guardAction } from "@/features/players/server/current-player";
import { failureReply } from "@/lib/action-response";

/**
 * Removes the acting player's place in the room with `code`, which takes their
 * answer with it, and returns the room as they now see it. A room's creator
 * leaves like anyone else and stays its creator.
 *
 * @param {unknown} code The room's code.
 */
export async function leaveRoom(code) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  /** @type {string | undefined} */
  let roomId;
  try {
    const room = await findRoomByCode(roomCode);
    roomId = room?.id;
    const leaveRefusal = roomRefusal(room, player.id, "leave", new Date());
    if (leaveRefusal) return leaveRefusal;

    const { count } = await prisma.iicebreakerPlace.deleteMany({
      where: { roomId: room.id, playerId: player.id },
    });
    // A leave from another tab can take the place after the room was read.
    if (count === 0) return NOT_IN_ROOM;

    revalidateYourRooms();
    await publish(roomChannel(room.id), {
      name: "left",
      data: { playerId: player.id },
    });

    return await roomReply("Room left", roomCode, player.id);
  } catch (error) {
    return failureReply(
      "Leaving a room failed",
      { room_id: roomId, player_id: player.id },
      error,
    );
  }
}
