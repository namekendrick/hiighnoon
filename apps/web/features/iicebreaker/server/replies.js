import "server-only";

import { findRoomByCode } from "@workspace/database/queries/iicebreaker";

import { roomForViewer } from "@/features/iicebreaker/lib/room-for-viewer";
import { ROOM_NOT_FOUND } from "@/features/iicebreaker/lib/room-refusal";

/**
 * The reply carrying the room with `code`, as read now and as `viewerId` sees
 * it, so it shows any write the action has just made.
 *
 * @param {string} message
 * @param {string} code A room code, in lowercase.
 * @param {string | null} viewerId The viewing player's id, or `null` for nobody.
 */
export async function roomReply(message, code, viewerId) {
  const room = await findRoomByCode(code);
  if (!room) return ROOM_NOT_FOUND;

  return {
    status: 200,
    message,
    data: { room: roomForViewer(room, viewerId, new Date()) },
  };
}
