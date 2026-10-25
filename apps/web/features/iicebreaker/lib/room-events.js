import {
  isFullWith,
  roomPlayer,
} from "@/features/iicebreaker/lib/room-for-viewer";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * What the server publishes to a room's channel after each write, never with
 * an answer's text.
 *
 * @typedef {{ name: "joined", data: { playerId: string, displayName: string } }
 *   | { name: "answered", data: { playerId: string } }
 *   | { name: "left", data: { playerId: string } }} RoomEvent
 */

/**
 * The channel a room's events go out on.
 *
 * @param {string} roomId
 * @returns {string}
 */
export function roomChannel(roomId) {
  return `iicebreaker:room:${roomId}`;
}

/**
 * The room after `event`, as `viewerId` sees it. A repeated event changes
 * nothing, and so does an answer or a leave by a player the room doesn't list.
 *
 * @param {ViewedRoom} room As the viewer sees it.
 * @param {string | null} viewerId
 * @param {{ name: string, data: any }} event A {@link RoomEvent}, or a kind
 *   this doesn't know.
 * @returns {ViewedRoom}
 */
export function roomAfterEvent(room, viewerId, { name, data }) {
  switch (name) {
    case "joined":
      return withJoined(room, viewerId, data);
    case "answered":
      return withAnswered(room, data);
    case "left":
      return withLeft(room, viewerId, data);
    default:
      return room;
  }
}

/**
 * @param {ViewedRoom} room
 * @param {string | null} viewerId
 * @param {{ playerId: string, displayName: string }} joined
 * @returns {ViewedRoom}
 */
function withJoined(room, viewerId, { playerId, displayName }) {
  if (room.players.some((player) => player.id === playerId)) return room;
  const joined = roomPlayer(
    { id: playerId, displayName, hasAnswered: false },
    viewerId,
  );

  return {
    ...withPlayers(room, [...room.players, joined]),
    viewerIsIn: room.viewerIsIn || joined.isViewer,
  };
}

/**
 * @param {ViewedRoom} room
 * @param {{ playerId: string }} answered
 * @returns {ViewedRoom}
 */
function withAnswered(room, { playerId }) {
  return {
    ...room,
    players: room.players.map((player) =>
      player.id === playerId ? { ...player, hasAnswered: true } : player,
    ),
  };
}

/**
 * @param {ViewedRoom} room
 * @param {string | null} viewerId
 * @param {{ playerId: string }} left
 * @returns {ViewedRoom}
 */
function withLeft(room, viewerId, { playerId }) {
  const viewerHasLeft = playerId === viewerId;

  return {
    ...withPlayers(
      room,
      room.players.filter((player) => player.id !== playerId),
    ),
    viewerIsIn: room.viewerIsIn && !viewerHasLeft,
    viewerAnswer: viewerHasLeft ? null : room.viewerAnswer,
  };
}

/**
 * @param {ViewedRoom} room
 * @param {RoomPlayer[]} players
 * @returns {ViewedRoom}
 */
function withPlayers(room, players) {
  return { ...room, players, isFull: isFullWith(players.length) };
}
