import {
  isFullWith,
  readsHidden,
  roomPlayer,
} from "@/features/iicebreaker/lib/room-for-viewer";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * What the server publishes to a room's channel after each write, never with
 * an answer's text. `hidden` and `unhidden` name the answer by its author, and
 * `reveal` carries the room's reveal after a change to it or its host.
 *
 * @typedef {{ name: "joined", data: { playerId: string, displayName: string } }
 *   | { name: "answered", data: { playerId: string } }
 *   | { name: "left", data: { playerId: string } }
 *   | { name: "hidden", data: { playerId: string } }
 *   | { name: "unhidden", data: { playerId: string } }
 *   | { name: "reveal", data: import("@/features/iicebreaker/lib/reveal").Reveal }} RoomEvent
 */

const READ_AGAIN_AFTER = new Set(["answered", "left", "hidden", "unhidden"]);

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
    case "hidden":
      return withHidden(room, data);
    case "unhidden":
      return withUnhidden(room, data);
    case "reveal":
      return withReveal(room, data);
    default:
      return room;
  }
}

/**
 * Whether the room must be read again to show `event` in full, once it's
 * applied. Events carry no answer's text, and a leave changes the reveal the
 * server derives, such as who hosts it.
 *
 * @param {ViewedRoom} room As the viewer sees it with `event` applied.
 * @param {{ name: string }} event A {@link RoomEvent}, or a kind this doesn't
 *   know.
 * @returns {boolean}
 */
export function needsReadAgain(room, { name }) {
  if (name === "reveal") return showsAnswerWithoutText(room);
  return READ_AGAIN_AFTER.has(name);
}

/**
 * @param {ViewedRoom} room
 * @returns {boolean}
 */
function showsAnswerWithoutText({ reveal, players }) {
  if (!reveal || reveal.authorId === null) return false;
  return !players.some(
    (player) => player.id === reveal.authorId && player.answer !== null,
  );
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
    {
      id: playerId,
      displayName,
      hasAnswered: false,
      answer: null,
      isHidden: false,
    },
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
  const players = room.players.filter((player) => player.id !== playerId);

  return {
    ...withPlayers(
      room,
      // Without a place, the viewer reads no answer and is told of none hidden.
      viewerHasLeft
        ? players.map((player) => ({
            ...player,
            answer: null,
            isHidden: false,
          }))
        : players,
    ),
    viewerIsIn: room.viewerIsIn && !viewerHasLeft,
    viewerIsCreator: room.viewerIsCreator && !viewerHasLeft,
    viewerAnswer: viewerHasLeft ? null : room.viewerAnswer,
    reveal: viewerHasLeft ? null : room.reveal,
  };
}

/**
 * The room's creator and the answer's author go on reading it, marked hidden,
 * and everyone else loses its text.
 *
 * @param {ViewedRoom} room
 * @param {{ playerId: string }} hidden The answer's author.
 * @returns {ViewedRoom}
 */
function withHidden(room, { playerId }) {
  return {
    ...room,
    players: room.players.map((player) => {
      if (player.id !== playerId) return player;
      return readsHidden(room, player)
        ? { ...player, isHidden: true }
        : { ...player, answer: null };
    }),
    reveal: withAnswerHidden(room.reveal, playerId, true),
  };
}

/**
 * The room's creator and the answer's author stop seeing it marked hidden.
 * Everyone else gets its text back only from a read.
 *
 * @param {ViewedRoom} room
 * @param {{ playerId: string }} unhidden The answer's author.
 * @returns {ViewedRoom}
 */
function withUnhidden(room, { playerId }) {
  return {
    ...room,
    players: room.players.map((player) =>
      player.id === playerId && readsHidden(room, player)
        ? { ...player, isHidden: false }
        : player,
    ),
    reveal: withAnswerHidden(room.reveal, playerId, false),
  };
}

/**
 * @param {import("@/features/iicebreaker/lib/reveal").Reveal | null} reveal
 * @param {string} authorId The author of the answer hidden or unhidden.
 * @param {boolean} isAnswerHidden
 * @returns {import("@/features/iicebreaker/lib/reveal").Reveal | null}
 */
function withAnswerHidden(reveal, authorId, isAnswerHidden) {
  return reveal?.authorId === authorId ? { ...reveal, isAnswerHidden } : reveal;
}

/**
 * Every change to the reveal moves its version on, and events can arrive out
 * of order, so only a newer version replaces the room's reveal. A viewer the
 * room gives no reveal, as one without a place, gets none from an event
 * either.
 *
 * @param {ViewedRoom} room
 * @param {import("@/features/iicebreaker/lib/reveal").Reveal} reveal
 * @returns {ViewedRoom}
 */
function withReveal(room, reveal) {
  if (!room.reveal || reveal.version <= room.reveal.version) return room;
  return { ...room, reveal };
}

/**
 * @param {ViewedRoom} room
 * @param {RoomPlayer[]} players
 * @returns {ViewedRoom}
 */
function withPlayers(room, players) {
  return { ...room, players, isFull: isFullWith(players.length) };
}
