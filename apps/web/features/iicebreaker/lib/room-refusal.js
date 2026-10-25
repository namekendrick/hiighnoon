import {
  isFullWith,
  isOpenAt,
} from "@/features/iicebreaker/lib/room-for-viewer";

/**
 * What a player asks to do in a room. `"live-updates"` is asking to follow it
 * live.
 *
 * @typedef {"join" | "answer" | "leave" | "live-updates"} RoomAction
 */

/**
 * @typedef {{ status: 403 | 404 | 409, message: string }} RoomRefusal
 */

/** @type {RoomRefusal} */
export const ROOM_NOT_FOUND = {
  status: 404,
  message: "We couldn't find that room.",
};

/** @type {RoomRefusal} */
export const NOT_IN_ROOM = {
  status: 403,
  message: "You're not in this room.",
};

/**
 * @param {{ places: { player: { id: string } }[] }} room As read.
 * @param {string} playerId
 * @returns {boolean}
 */
export function hasPlace(room, playerId) {
  return room.places.some(({ player }) => player.id === playerId);
}

/**
 * The refusal an action in a room returns as-is instead of acting for the
 * player, or `null` when it may act.
 *
 * @param {{ closesAt: Date, places: { player: { id: string } }[] } | null} room
 *   As read, or `null` when no room has the code.
 * @param {string} playerId The acting player's id.
 * @param {RoomAction} action
 * @param {Date} moment
 * @returns {RoomRefusal | null}
 */
export function roomRefusal(room, playerId, action, moment) {
  if (!room) return ROOM_NOT_FOUND;
  if (!isOpenAt(room, moment))
    return { status: 409, message: "This room has closed." };
  if (hasPlace(room, playerId)) return null;
  if (action === "join")
    return isFullWith(room.places.length)
      ? { status: 409, message: "This room is full." }
      : null;
  return NOT_IN_ROOM;
}
