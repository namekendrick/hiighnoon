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

/**
 * The reply to an action that failed, once the failure is reported.
 *
 * @param {string} description What failed, such as "Joining a room failed".
 * @param {{ room_id?: string, player_id: string | null }} context
 * @param {unknown} error
 * @returns {{ status: 500, message: string }}
 */
export function failureReply(description, context, error) {
  console.error(description, { ...context, error_message: error?.message });
  return { status: 500, message: "Something went wrong." };
}
