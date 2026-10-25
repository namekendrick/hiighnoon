"use server";

import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { ROOM_NOT_FOUND } from "@/features/iicebreaker/lib/room-refusal";
import { failureReply, roomReply } from "@/features/iicebreaker/server/replies";
import { getCurrentPlayer } from "@/features/players/server/current-player";

/**
 * The room with `code` as the current player sees it, the same room its page
 * renders, for the browser to read it again. A player in the room sees their
 * own answer, and anyone else, nobody included, sees only who has answered.
 *
 * @param {unknown} code The room's code.
 */
export async function readRoom(code) {
  const player = await getCurrentPlayer();
  const viewerId = player?.id ?? null;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  try {
    return await roomReply("Room read", roomCode, viewerId);
  } catch (error) {
    return failureReply(
      "Reading a room failed",
      { player_id: viewerId },
      error,
    );
  }
}
