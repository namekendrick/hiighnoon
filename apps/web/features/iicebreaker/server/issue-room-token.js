"use server";

import { findRoomByCode } from "@workspace/database/queries/iicebreaker";
import { issueToken } from "@workspace/realtime/server";

import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { roomChannel } from "@/features/iicebreaker/lib/room-events";
import {
  ROOM_NOT_FOUND,
  roomRefusal,
} from "@/features/iicebreaker/lib/room-refusal";
import { failureReply } from "@/features/iicebreaker/server/replies";
import { guardAction } from "@/features/players/server/current-player";

/**
 * A token that lets the acting player follow the room with `code` live, and be
 * marked here in it as themselves, while they have a place in it and it's
 * open. The browser asks again to renew it, so a player who has left, or a
 * room that has closed, gets no new one.
 *
 * @param {unknown} code The room's code.
 */
export async function issueRoomToken(code) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  const roomCode = readRoomCode(code);
  if (!roomCode) return ROOM_NOT_FOUND;

  /** @type {string | undefined} */
  let roomId;
  try {
    const room = await findRoomByCode(roomCode, player.id);
    roomId = room?.id;
    const tokenRefusal = roomRefusal(
      room,
      player.id,
      "live-updates",
      new Date(),
    );
    if (tokenRefusal) return tokenRefusal;

    const token = await issueToken(player.id, [roomChannel(room.id)]);
    if (!token) return { status: 503, message: "Live updates are off." };

    return { status: 200, message: "Token issued", data: { token } };
  } catch (error) {
    return failureReply(
      "Issuing a room token failed",
      { room_id: roomId, player_id: player.id },
      error,
    );
  }
}
