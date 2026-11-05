/**
 * A player's place in a room, as the merge reads it.
 *
 * @typedef {{ roomId: string, hasAnswered: boolean }} Place
 */

/**
 * What merging a guest into a registered player does to iicebreaker's rows,
 * as lists of room ids. Every answer and place it deletes or moves is the
 * guest's.
 *
 * @typedef {object} MergePlan
 * @property {string[]} deleteAnswers Rooms where both answered. The registered
 *   player's answer wins.
 * @property {string[]} moveAnswers Rooms both are in where only the guest
 *   answered. The answer moves onto the registered player's place.
 * @property {string[]} deletePlaces Every room both are in.
 * @property {string[]} movePlaces Rooms the registered player isn't in. The
 *   place moves to them, and its answer follows it.
 * @property {string[]} changeCreators Rooms the guest created, which the
 *   registered player becomes the creator of.
 * @property {string[]} changeHosts Rooms the guest hosts, which the registered
 *   player becomes the host of.
 * @property {string[]} changeRevealAuthors Rooms whose reveal shows an answer
 *   the guest still has, which then shows the registered player's: the
 *   guest's, moved to them, or their own where both answered, marked shown so
 *   that the reveal can't show it again.
 * @property {string[]} changeRevealVersions Every room whose host or reveal
 *   changes, once each, whose reveal's version moves on by one.
 */

/**
 * Plans how a guest's places, answers and rooms move to the registered player
 * they sign in as.
 *
 * @param {object} reads
 * @param {Place[]} reads.guestPlaces
 * @param {Place[]} reads.playerPlaces The registered player's places in the
 *   rooms the guest is in.
 * @param {string[]} reads.createdRoomIds The rooms the guest created, whether
 *   or not they're still in them.
 * @param {string[]} reads.hostedRoomIds The rooms the guest hosts, whether or
 *   not they're still in them.
 * @param {string[]} reads.revealAuthorRoomIds The rooms whose reveal shows
 *   the guest's answer, or did until the guest left with it.
 * @returns {MergePlan}
 */
export function planMerge({
  guestPlaces,
  playerPlaces,
  createdRoomIds,
  hostedRoomIds,
  revealAuthorRoomIds,
}) {
  const playerPlaceIn = new Map(
    playerPlaces.map((place) => [place.roomId, place]),
  );
  const guestAnsweredIn = new Set(
    guestPlaces.flatMap(({ roomId, hasAnswered }) =>
      hasAnswered ? [roomId] : [],
    ),
  );

  // A reveal whose answer went with the guest when they left goes on showing
  // it gone, until deleting the guest clears it.
  const changeRevealAuthors = revealAuthorRoomIds.filter((roomId) =>
    guestAnsweredIn.has(roomId),
  );

  /** @type {MergePlan} */
  const plan = {
    deleteAnswers: [],
    moveAnswers: [],
    deletePlaces: [],
    movePlaces: [],
    changeCreators: [...createdRoomIds],
    changeHosts: [...hostedRoomIds],
    changeRevealAuthors,
    changeRevealVersions: [
      ...new Set([...hostedRoomIds, ...changeRevealAuthors]),
    ],
  };
  for (const { roomId, hasAnswered } of guestPlaces) {
    const playerPlace = playerPlaceIn.get(roomId);
    if (playerPlace) {
      if (hasAnswered && playerPlace.hasAnswered)
        plan.deleteAnswers.push(roomId);
      else if (hasAnswered) plan.moveAnswers.push(roomId);
      plan.deletePlaces.push(roomId);
    } else {
      plan.movePlaces.push(roomId);
    }
  }
  return plan;
}
