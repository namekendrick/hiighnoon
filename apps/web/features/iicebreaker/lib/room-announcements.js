/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 */

/**
 * What a screen reader announces as the room goes from `before` to `after`:
 * each player other than the viewer who has joined or first answered.
 *
 * @param {ViewedRoom} before
 * @param {ViewedRoom} after
 * @returns {string[]}
 */
export function announcementsBetween(before, after) {
  const playersBefore = new Map(
    before.players.map((player) => [player.id, player]),
  );

  return after.players.flatMap((player) => {
    if (player.isViewer) return [];

    const playerBefore = playersBefore.get(player.id);
    if (!playerBefore) return [`${player.displayName} joined the room.`];
    if (player.hasAnswered && !playerBefore.hasAnswered)
      return [`${player.displayName} answered.`];
    return [];
  });
}
