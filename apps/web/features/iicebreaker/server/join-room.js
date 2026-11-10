"use server";

import { prisma } from "@workspace/database";
import { publish } from "@workspace/realtime/server";

import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { roomChannel } from "@/features/iicebreaker/lib/room-events";
import {
  ROOM_NOT_FOUND,
  hasPlace,
  roomRefusal,
} from "@/features/iicebreaker/lib/room-refusal";
import { roomReply } from "@/features/iicebreaker/server/replies";
import { revalidateYourRooms } from "@/features/iicebreaker/server/revalidate-your-rooms";
import { guardAction } from "@/features/players/server/current-player";
import { failureReply } from "@/lib/action-response";

/**
 * Gives the acting player a place in the room with `code`, and returns the
 * room as they now see it. A player who already has a place keeps it as it
 * is, so a second tab or device adds no second place.
 *
 * @param {unknown} code The room's code.
 */
export async function joinRoom(code) {
  const { player, refusal } = await guardAction({ requireDisplayName: true });
  if (refusal) return refusal;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  /** @type {string | undefined} */
  let roomId;
  let isNewPlace = false;
  try {
    const joinRefusal = await prisma.$transaction(async (tx) => {
      // Joins to one room wait here for each other, so each counts the places
      // the one before it added, and none can take the room past full.
      const [locked] = await tx.$queryRaw`
        SELECT "id" FROM "IicebreakerRoom" WHERE "code" = ${roomCode} FOR UPDATE`;
      roomId = locked?.id;

      const room = locked
        ? await tx.iicebreakerRoom.findUnique({
            where: { id: locked.id },
            select: {
              closesAt: true,
              creatorId: true,
              hostId: true,
              places: { select: { player: { select: { id: true } } } },
            },
          })
        : null;
      const refused = roomRefusal(room, player.id, "join", new Date());
      if (refused) return refused;

      if (!hasPlace(room, player.id)) {
        await tx.iicebreakerPlace.create({
          data: { roomId: locked.id, playerId: player.id },
        });
        isNewPlace = true;
      }
      return null;
    });
    if (joinRefusal) return joinRefusal;

    if (isNewPlace) {
      revalidateYourRooms();
      await publish(roomChannel(roomId), {
        name: "joined",
        data: { playerId: player.id, displayName: player.displayName },
      });
    }

    return await roomReply("Room joined", roomCode, player.id);
  } catch (error) {
    return failureReply(
      "Joining a room failed",
      { room_id: roomId, player_id: player.id },
      error,
    );
  }
}
