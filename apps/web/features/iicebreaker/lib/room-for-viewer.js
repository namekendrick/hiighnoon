import { initialsOf } from "@/features/iicebreaker/lib/initials";

const ROOM_CAPACITY = 50;

/**
 * @typedef {object} RoomPlayer
 * @property {string} id
 * @property {string} displayName
 * @property {string} initials
 * @property {boolean} hasAnswered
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
 * @property {string | null} viewerAnswer The viewer's own answer, or `null`
 *   when they haven't given one. No other player's answer is ever part of it.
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
 * @param {{ id: string, displayName: string, hasAnswered: boolean }} player
 * @param {string | null} viewerId
 * @returns {RoomPlayer}
 */
export function roomPlayer({ id, displayName, hasAnswered }, viewerId) {
  return {
    id,
    displayName,
    initials: initialsOf(displayName),
    hasAnswered,
    isViewer: id === viewerId,
  };
}

/**
 * The room as `viewerId` sees it at `moment`.
 *
 * @param {import("@workspace/database/queries/iicebreaker").Room} room As
 *   read, with its players in the order they joined.
 * @param {string | null} viewerId The viewing player's id, or `null` for nobody.
 * @param {Date} moment
 * @returns {ViewedRoom}
 */
export function roomForViewer(room, viewerId, moment) {
  const players = room.places.map(({ player, answer }) =>
    roomPlayer(
      {
        id: player.id,
        displayName: player.displayName ?? "",
        hasAnswered: answer !== null,
      },
      viewerId,
    ),
  );
  const viewerPlace = room.places.find(({ player }) => player.id === viewerId);

  return {
    id: room.id,
    code: room.code,
    date: room.date,
    closesAt: room.closesAt,
    isOpen: isOpenAt(room, moment),
    isFull: isFullWith(players.length),
    question: room.question.text,
    players,
    viewerIsIn: Boolean(viewerPlace),
    viewerAnswer: viewerPlace?.answer?.text ?? null,
  };
}
