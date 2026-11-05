"use server";

import { prisma } from "@workspace/database";

import { checkRateLimit } from "@/features/auth/server/rate-limit";
import { newRoomCode } from "@/features/iicebreaker/lib/room-code";
import { failureReply } from "@/features/iicebreaker/server/replies";
import { revalidateYourRooms } from "@/features/iicebreaker/server/revalidate-your-rooms";
import { getTodaysQuestion } from "@/features/iicebreaker/server/todays-question";
import { endOfLocalDate } from "@/features/players/lib/local-date";
import { guardAction } from "@/features/players/server/current-player";
import { isPrismaError } from "@/lib/prisma-error";

const ROOM_STARTS_PER_PLAYER = {
  name: "iicebreaker_room_starts_per_player",
  max: 10,
  windowMs: 60 * 60 * 1000,
};

// How many times a new code is drawn after drawing one another room has.
const CODE_RETRIES = 5;

/**
 * Starts a room asking the question the acting player sees today, with them
 * as its creator, its host and its first player, and returns its code. The
 * room closes when their local date ends.
 */
export async function startRoom() {
  const { player, refusal } = await guardAction({ requireDisplayName: true });
  if (refusal) return refusal;

  const allowed = await checkRateLimit(
    `${ROOM_STARTS_PER_PLAYER.name}:${player.id}`,
    ROOM_STARTS_PER_PLAYER,
  );
  if (!allowed) {
    console.warn("Room start rate limit reached", {
      limit: ROOM_STARTS_PER_PLAYER.name,
    });
    return {
      status: 429,
      message: "You've started a lot of rooms. Please try again later.",
    };
  }

  try {
    const { localDate, question } = await getTodaysQuestion(player);
    if (!question)
      return { status: 404, message: "There's no question today." };

    const code = await createRoom({
      date: localDate,
      closesAt: endOfLocalDate(player, localDate),
      questionId: question.id,
      creatorId: player.id,
    });
    revalidateYourRooms();
    return { status: 200, message: "Room started", data: { code } };
  } catch (error) {
    return failureReply(
      "Starting a room failed",
      { player_id: player.id },
      error,
    );
  }
}

/**
 * Creates the room, hosted by its creator, and the creator's place in one
 * write, under a new code.
 *
 * @param {{ date: string, closesAt: Date, questionId: string, creatorId: string }} room
 * @returns {Promise<string>} The room's code.
 */
async function createRoom(room) {
  for (let attempt = 0; attempt <= CODE_RETRIES; attempt += 1) {
    const code = newRoomCode();
    try {
      await prisma.iicebreakerRoom.create({
        data: {
          ...room,
          hostId: room.creatorId,
          code,
          places: { create: { playerId: room.creatorId } },
        },
        select: { code: true },
      });
      return code;
    } catch (error) {
      // P2002 is a unique constraint refusing the write, and of a new room's
      // unique values, only its code can already be taken.
      if (!isPrismaError(error, "P2002")) throw error;
    }
  }
  throw new Error("Every room code drawn was already taken");
}
