import { useRef, useState } from "react";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * @typedef {object} OpenAnswer
 * @property {(RoomPlayer & { answer: string }) | null} player Its author, or
 *   `null` while no answer is open.
 * @property {number} index Its author's place in the room's order, from 0.
 * @property {(playerId: string, opener: HTMLButtonElement) => void} open
 *   Focus goes back to `opener` when it closes.
 * @property {() => void} close
 * @property {() => void} clear Closes it without moving focus, for the reveal
 *   to take its place.
 */

/**
 * The answer the viewer opened from the room's list of players, while they
 * can read it. One they can no longer read stays closed, even once its author
 * rejoins and answers again.
 *
 * @param {ViewedRoom} room As the viewer sees it.
 * @returns {OpenAnswer}
 */
export function useOpenAnswer(room) {
  const [authorId, setAuthorId] = useState(/** @type {string | null} */ (null));
  const opener = useRef(/** @type {HTMLButtonElement | null} */ (null));

  const index = room.players.findIndex(
    (player) => player.id === authorId && player.answer !== null,
  );
  if (authorId !== null && index === -1) setAuthorId(null);

  return {
    player: index === -1 ? null : room.players[index],
    index,
    open: (playerId, button) => {
      opener.current = button;
      setAuthorId(playerId);
    },
    close: () => {
      setAuthorId(null);
      opener.current?.focus();
    },
    clear: () => setAuthorId(null),
  };
}
