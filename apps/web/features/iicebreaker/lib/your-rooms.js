import { iicebreakerRoomRoute, iicebreakerRoute } from "@/constants/routes";
import { isOpenAt } from "@/features/iicebreaker/lib/room-for-viewer";
import { localDateOf } from "@/features/players/lib/local-date";

/**
 * @typedef {import("@workspace/database/queries/iicebreaker").PlayerRooms} PlayerRooms
 * @typedef {import("@workspace/database/queries/iicebreaker").PlayerRoom} PlayerRoom
 * @typedef {import("@workspace/database/queries/iicebreaker").Question} Question
 * @typedef {import("@/features/games/lib/status").Chip} Chip
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 */

/**
 * @param {PlayerRooms} playerRooms
 * @param {Date} moment
 * @returns {string}
 */
export function cardLink(playerRooms, moment) {
  return linkTo(openRoomsAt(playerRooms, moment));
}

/** @type {Chip} */
const WAITING_ON_YOUR_ANSWER = { label: "Waiting on your answer" };

/** @type {Chip} */
const PLAYED_TODAY = { label: "Played today", icon: "check" };

/** @type {Chip} */
const NEW_QUESTION = { label: "New question" };

/**
 * The chip on iicebreaker's game card at `moment`, or `null` while there's no
 * question today. "Played today" means the player's latest answer was given on
 * their local date, so a room still open that they answered before their
 * midnight leaves them on "New question".
 *
 * @param {PlayerRooms} playerRooms
 * @param {Player | null} player
 * @param {Question | null} todaysQuestion
 * @param {Date} moment
 * @returns {Chip | null}
 */
export function cardChip(playerRooms, player, todaysQuestion, moment) {
  if (!todaysQuestion) return null;
  if (openRoomsAt(playerRooms, moment).some((room) => !room.hasAnswered)) {
    return WAITING_ON_YOUR_ANSWER;
  }
  const { latestAnswerAt } = playerRooms;
  if (
    latestAnswerAt &&
    localDateOf(player, latestAnswerAt) === localDateOf(player, moment)
  ) {
    return PLAYED_TODAY;
  }
  return NEW_QUESTION;
}

/**
 * @typedef {object} WayBack
 * @property {string} label
 * @property {string} href
 */

/**
 * A closed or full room's way back, or `null` when the player has no other
 * open room, and the room's own button starts a room instead.
 *
 * @param {PlayerRooms} playerRooms
 * @param {string} code The closed or full room's code.
 * @param {Date} moment
 * @returns {WayBack | null}
 */
export function wayBack(playerRooms, code, moment) {
  const rooms = openRoomsAt(playerRooms, moment).filter(
    (room) => room.code !== code,
  );
  if (rooms.length === 0) return null;
  return {
    label: rooms.length === 1 ? "Back to your room" : "See your rooms",
    href: linkTo(rooms),
  };
}

/**
 * One of the player's rooms as `/iicebreaker` lists it: a link to it, and its
 * lines.
 *
 * @typedef {object} ListedRoom
 * @property {string} href
 * @property {string | null} startedBy Who started it, or `null` when they
 *   can't be named, as once they're deleted.
 * @property {string} playersLine How many players it has, such as "5 players".
 * @property {string} answeredLine Whether the player has answered it:
 *   "Answered" or "Not answered yet".
 * @property {string | null} question Its question, or `null` when that's
 *   today's question.
 */

/**
 * The player's rooms as `/iicebreaker` lists them at `moment`, the room they
 * joined last first.
 *
 * @param {PlayerRooms} playerRooms
 * @param {string | null} playerId
 * @param {Question | null} todaysQuestion `null` on a day with no question,
 *   when every room shows its own.
 * @param {Date} moment
 * @returns {ListedRoom[]}
 */
export function listedRooms(playerRooms, playerId, todaysQuestion, moment) {
  return openRoomsAt(playerRooms, moment)
    .sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime())
    .map((room) => ({
      href: iicebreakerRoomRoute(room.code),
      startedBy: startedByLine(room.creator, playerId),
      playersLine: `${room.playerCount} ${room.playerCount === 1 ? "player" : "players"}`,
      answeredLine: room.hasAnswered ? "Answered" : "Not answered yet",
      question:
        room.question.id === todaysQuestion?.id ? null : room.question.text,
    }));
}

/**
 * @param {PlayerRoom[]} rooms
 * @returns {string}
 */
function linkTo(rooms) {
  return rooms.length === 1
    ? iicebreakerRoomRoute(rooms[0].code)
    : iicebreakerRoute;
}

/**
 * @param {PlayerRoom["creator"]} creator
 * @param {string | null} playerId
 * @returns {string | null}
 */
function startedByLine(creator, playerId) {
  if (creator?.id === playerId) return "You started it";
  return creator?.displayName ? `Started by ${creator.displayName}` : null;
}

/**
 * The player's rooms still open at `moment`, which can be later than the
 * moment they were read at, as when a room closes in front of the player.
 *
 * @param {PlayerRooms} playerRooms
 * @param {Date} moment
 * @returns {PlayerRoom[]}
 */
function openRoomsAt({ rooms }, moment) {
  return rooms.filter((room) => isOpenAt(room, moment));
}
