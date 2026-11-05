import { useState } from "react";

import { takenOverBy } from "@/features/iicebreaker/lib/reveal";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * The player who took the reveal over from the viewer, for as long as they
 * host it and it runs, or `null`. The take-over can reach the screen with an
 * event or with a read, as after a move the server refused because someone
 * else hosts.
 *
 * @param {ViewedRoom} room As the viewer sees it now.
 * @returns {RoomPlayer | null}
 */
export function useTakenOverBy(room) {
  const [seen, setSeen] = useState(room);
  const [takerId, setTakerId] = useState(/** @type {string | null} */ (null));

  if (room !== seen) {
    setSeen(room);
    const taker = takenOverBy(seen, room);
    // Cleared once the taker is replaced or the reveal ends, so that a later
    // reveal of theirs isn't put down to this take-over.
    if (taker) setTakerId(taker.id);
    else if (takerId !== null && !hostsItRunning(room, takerId))
      setTakerId(null);
  }

  if (takerId === null || !hostsItRunning(room, takerId)) return null;
  return room.players.find(({ id }) => id === takerId) ?? null;
}

/**
 * @param {ViewedRoom} room
 * @param {string} playerId
 * @returns {boolean}
 */
function hostsItRunning(room, playerId) {
  return room.reveal?.isRunning === true && room.reveal.hostId === playerId;
}
