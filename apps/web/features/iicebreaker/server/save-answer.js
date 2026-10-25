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
import { answerSchema } from "@/features/iicebreaker/schemas/answer";
import { failureReply, roomReply } from "@/features/iicebreaker/server/replies";
import { revalidateYourRooms } from "@/features/iicebreaker/server/revalidate-your-rooms";
import { guardAction } from "@/features/players/server/current-player";
import { invalidFields } from "@/lib/action-response";
import { isPrismaError } from "@/lib/prisma-error";

/**
 * Saves the acting player's answer to the room with `code`, replacing any
 * answer they gave before, and returns the room as they now see it. It's the
 * one action that saves an answer.
 *
 * @param {unknown} code The room's code.
 * @param {unknown} values `{ answer }` from the answer form.
 */
export async function saveAnswer(code, values) {
  const { player, refusal } = await guardAction({ requireDisplayName: true });
  if (refusal) return refusal;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  const validatedFields = answerSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);
  const { answer } = validatedFields.data;

  /** @type {string | undefined} */
  let roomId;
  try {
    const room = await findRoomByCode(roomCode, player.id);
    roomId = room?.id;
    const answerRefusal = roomRefusal(room, player.id, "answer", new Date());
    if (answerRefusal) return answerRefusal;

    const isSaved = await writeAnswer(
      { roomId: room.id, playerId: player.id },
      answer,
    );
    if (!isSaved) return NOT_IN_ROOM;

    revalidateYourRooms();
    await publish(roomChannel(room.id), {
      name: "answered",
      data: { playerId: player.id },
    });

    return await roomReply("Answer saved", roomCode, player.id);
  } catch (error) {
    return failureReply(
      "Saving an answer failed",
      { room_id: roomId, player_id: player.id },
      error,
    );
  }
}

/**
 * Creates or replaces the answer of a player's place in a room.
 *
 * @param {{ roomId: string, playerId: string }} place
 * @param {string} text
 * @returns {Promise<boolean>} `false` when the place has gone since the room
 *   was read, as when its player has just left in another tab.
 */
async function writeAnswer(place, text) {
  try {
    await prisma.iicebreakerAnswer.upsert({
      where: { roomId_playerId: place },
      create: { ...place, text },
      update: { text },
    });
    return true;
  } catch (error) {
    // P2003 is a foreign key refusing the write, and an answer's only foreign
    // key is its place's.
    if (!isPrismaError(error, "P2003")) throw error;
    return false;
  }
}
