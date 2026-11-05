import { revealShowing } from "@/features/iicebreaker/lib/reveal";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * What a screen reader announces as the room goes from `before` to `after`:
 * each player other than the viewer who has joined or first answered, and the
 * room's creator hiding or unhiding the viewer's answer.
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
    const playerBefore = playersBefore.get(player.id);
    if (player.isViewer) return hidingOf(player, playerBefore, after);

    if (!playerBefore) return [`${player.displayName} joined the room.`];
    if (player.hasAnswered && !playerBefore.hasAnswered)
      return [`${player.displayName} answered.`];
    return [];
  });
}

/**
 * What the screen of a player following the reveal announces as the room goes
 * from `before` to `after`.
 *
 * @param {ViewedRoom} before
 * @param {ViewedRoom} after
 * @returns {string[]}
 */
export function revealAnnouncementsBetween(before, after) {
  const was = revealShowing(before);
  const is = revealShowing(after);

  if (was && after.reveal?.isRunning === false)
    return ["The reveal has ended."];
  const news = takeOverBetween(before, after);
  if (is?.kind === "answer") {
    const isSameAnswer =
      was?.kind === "answer" && was.author.id === is.author.id;
    const wasRevealed = isSameAnswer && before.reveal.isAuthorRevealed;
    if (!isSameAnswer) news.push(is.author.answer);
    if (after.reveal.isAuthorRevealed && !wasRevealed)
      news.push(`Written by ${is.author.displayName}`);
  } else if (
    hasShownEveryAnswer(after, is) &&
    !hasShownEveryAnswer(before, was)
  )
    news.push("You've seen all the answers.");
  return news;
}

/**
 * The notice of a take-over, for the host it took the reveal from and for the
 * players following it.
 *
 * @param {string} takerName The display name of the player who took it over.
 * @returns {string}
 */
export function takeOverNotice(takerName) {
  return `${takerName} took over the reveal.`;
}

/**
 * The take-over a follower is told of: the host the reveal was taken from has
 * their own notice, and the player who took it over needs none.
 *
 * @param {ViewedRoom} before
 * @param {ViewedRoom} after
 * @returns {string[]}
 */
function takeOverBetween(before, after) {
  if (!before.reveal || !after.reveal) return [];
  if (after.reveal.hostId === before.reveal.hostId) return [];
  const hostBefore = before.players.find(
    ({ id }) => id === before.reveal.hostId,
  );
  const hostAfter = after.players.find(({ id }) => id === after.reveal.hostId);
  if (!hostAfter || hostAfter.isViewer || hostBefore?.isViewer) return [];
  return [takeOverNotice(hostAfter.displayName)];
}

/**
 * @param {ViewedRoom} room
 * @param {import("@/features/iicebreaker/lib/reveal").RevealShowing | null} showing
 *   What its reveal shows.
 * @returns {boolean}
 */
function hasShownEveryAnswer(room, showing) {
  return showing?.kind === "none" && room.reveal.answersLeft === 0;
}

/**
 * The room's creator hides and unhides by their own hand, so they hear
 * nothing.
 *
 * @param {RoomPlayer} viewer The viewer's row after.
 * @param {RoomPlayer | undefined} viewerBefore Their row before, if they had
 *   one.
 * @param {ViewedRoom} room After.
 * @returns {string[]}
 */
function hidingOf(viewer, viewerBefore, room) {
  if (room.viewerIsCreator || !viewerBefore) return [];
  if (viewer.isHidden === viewerBefore.isHidden) return [];
  return [
    viewer.isHidden
      ? "The room's creator hid your answer."
      : "The room's creator unhid your answer.",
  ];
}
