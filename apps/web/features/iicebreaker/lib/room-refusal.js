import { REVEAL_MOVES, hostOf } from "@/features/iicebreaker/lib/reveal";
import {
  isFullWith,
  isOpenAt,
} from "@/features/iicebreaker/lib/room-for-viewer";

/**
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealMove} RevealMove
 */

/**
 * What a player asks to do in a room. `"live-updates"` is asking to follow it
 * live, `"hide"` and `"unhide"` act on any player's answer, and a
 * {@link RevealMove} moves the room's reveal.
 *
 * @typedef {"join" | "answer" | "leave" | "live-updates" | "hide" | "unhide" | RevealMove} RoomAction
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

/** @type {Set<RoomAction>} */
const HIDING_ACTIONS = new Set(["hide", "unhide"]);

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
 * @param {{ closesAt: Date, creatorId: string | null, hostId: string | null, places: { player: { id: string } }[] } | null} room
 *   As read, or `null` when no room has the code.
 * @param {string} playerId The acting player's id.
 * @param {RoomAction} action
 * @param {Date} moment
 * @returns {RoomRefusal | null}
 */
export function roomRefusal(room, playerId, action, moment) {
  if (!room) return ROOM_NOT_FOUND;
  // Hiding goes on in a closed room, so its record can still be cleaned up.
  if (!isOpenAt(room, moment) && !HIDING_ACTIONS.has(action))
    return { status: 409, message: "This room has closed." };
  const isIn = hasPlace(room, playerId);
  if (action === "join")
    return !isIn && isFullWith(room.places.length)
      ? { status: 409, message: "This room is full." }
      : null;
  if (!isIn) return NOT_IN_ROOM;
  if (HIDING_ACTIONS.has(action) && room.creatorId !== playerId)
    return {
      status: 403,
      message: "Only the room's creator can hide answers.",
    };
  // While nobody hosts, anyone may make the host's moves.
  const hostId = hostOf(room);
  if (REVEAL_MOVES[action]?.hostOnly && hostId !== null && hostId !== playerId)
    return { status: 403, message: "Only the host can do that." };
  return null;
}
