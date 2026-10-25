/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 * @typedef {RoomPlayer & { isHere: boolean | null }} PresentPlayer `isHere` is
 *   `null` while who's here isn't known.
 */

/**
 * The room's players, each marked here while they have the room open. Who's
 * here is known only once the viewer's own client is present: before that,
 * as while the viewer isn't following the room, nobody is marked either way.
 *
 * @param {RoomPlayer[]} players
 * @param {string[]} presentIds The ids of the clients present on the room's
 *   channel, which are players' ids.
 * @returns {PresentPlayer[]}
 */
export function playersWithPresence(players, presentIds) {
  const here = new Set(presentIds);
  const isKnown = players.some(
    (player) => player.isViewer && here.has(player.id),
  );

  return players.map((player) => ({
    ...player,
    isHere: isKnown ? here.has(player.id) : null,
  }));
}
