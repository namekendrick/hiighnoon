import { initialsOf } from "@/features/iicebreaker/lib/initials";
import { revealOf } from "@/features/iicebreaker/lib/reveal";

const ROOM_CAPACITY = 50;

/**
 * @typedef {object} RoomPlayer
 * @property {string} id
 * @property {string} displayName
 * @property {string} initials
 * @property {boolean} hasAnswered
 * @property {string | null} answer Their answer, when the viewer may read it.
 * @property {boolean} isHidden Whether the room's creator has hidden their
 *   answer. Only the creator and the answer's author are told: to everyone
 *   else, it's `false`.
 * @property {boolean} isViewer
 */

/**
 * The room as a browser sees it.
 *
 * @typedef {object} ViewedRoom
 * @property {string} id
 * @property {string} code
 * @property {string} date `YYYY-MM-DD`, its creator's local date when they
 *   started it.
 * @property {Date} closesAt
 * @property {boolean} isOpen At the moment it was viewed.
 * @property {boolean} isFull
 * @property {string} question
 * @property {RoomPlayer[]} players In the order they joined.
 * @property {boolean} viewerIsIn Whether the viewer has a place in it.
 * @property {boolean} viewerIsCreator Whether the viewer is its creator,
 *   holding a place in it.
 * @property {string | null} viewerAnswer The viewer's own answer, or `null`
 *   when they haven't given one.
 * @property {import("@/features/iicebreaker/lib/reveal").Reveal | null} reveal
 *   For a viewer with a place in the open room, and `null` for anyone else.
 */

/**
 * A room is open until its closing moment, and closed from then on.
 *
 * @param {{ closesAt: Date }} room
 * @param {Date} moment
 * @returns {boolean}
 */
export function isOpenAt(room, moment) {
  return moment.getTime() < room.closesAt.getTime();
}

/**
 * @param {number} playerCount
 * @returns {boolean}
 */
export function isFullWith(playerCount) {
  return playerCount >= ROOM_CAPACITY;
}

/**
 * A player's row in the room as `viewerId` sees it.
 *
 * @param {{ id: string, displayName: string, hasAnswered: boolean, answer: string | null, isHidden: boolean }} player
 * @param {string | null} viewerId
 * @returns {RoomPlayer}
 */
export function roomPlayer(
  { id, displayName, hasAnswered, answer, isHidden },
  viewerId,
) {
  return {
    id,
    displayName,
    initials: initialsOf(displayName),
    hasAnswered,
    answer,
    isHidden,
    isViewer: id === viewerId,
  };
}

/**
 * The room as `viewerId` sees it at `moment`. It decides which answers the
 * viewer reads, so a room as read reaches a browser only through it.
 *
 * @param {import("@workspace/database/queries/iicebreaker").Room} room As
 *   read, with its players in the order they joined.
 * @param {string | null} viewerId The viewing player's id, or `null` for nobody.
 * @param {Date} moment
 * @returns {ViewedRoom}
 */
export function roomForViewer(room, viewerId, moment) {
  const viewerPlace = room.places.find(({ player }) => player.id === viewerId);
  const viewerIsIn = Boolean(viewerPlace);
  const viewerIsCreator = viewerIsIn && room.creatorId === viewerId;
  const players = room.places.map(({ player, answer }) => {
    const readsHiddenAnswer = readsHidden(
      { viewerIsCreator },
      { isViewer: player.id === viewerId },
    );
    return roomPlayer(
      {
        id: player.id,
        displayName: player.displayName ?? "",
        hasAnswered: answer !== null,
        answer: readableText(answer, viewerIsIn, readsHiddenAnswer),
        isHidden: readsHiddenAnswer && answer?.isHidden === true,
      },
      viewerId,
    );
  });

  const isOpen = isOpenAt(room, moment);

  return {
    id: room.id,
    code: room.code,
    date: room.date,
    closesAt: room.closesAt,
    isOpen,
    isFull: isFullWith(players.length),
    question: room.question.text,
    players,
    viewerIsIn,
    viewerIsCreator,
    viewerAnswer: viewerPlace?.answer?.text ?? null,
    reveal: viewerIsIn && isOpen ? revealOf(room) : null,
  };
}

/**
 * Whether the viewer reads an answer while it's hidden: only its author does,
 * and the room's creator while they hold a place.
 *
 * @param {Pick<ViewedRoom, "viewerIsCreator">} room As the viewer sees it.
 * @param {Pick<RoomPlayer, "isViewer">} author The answer's author's row.
 * @returns {boolean}
 */
export function readsHidden({ viewerIsCreator }, { isViewer }) {
  return viewerIsCreator || isViewer;
}

/**
 * The text of an answer when the viewer may read it, or `null`. A viewer with a
 * place reads every answer that isn't hidden, and one without a place, nobody
 * included, reads none.
 *
 * @param {{ text: string, isHidden: boolean } | null} answer As read, or `null`
 *   before it's given.
 * @param {boolean} viewerIsIn Whether the viewer has a place in the room.
 * @param {boolean} readsHiddenAnswer As {@link readsHidden} says.
 * @returns {string | null}
 */
function readableText(answer, viewerIsIn, readsHiddenAnswer) {
  if (!viewerIsIn || !answer) return null;
  return answer.isHidden && !readsHiddenAnswer ? null : answer.text;
}
