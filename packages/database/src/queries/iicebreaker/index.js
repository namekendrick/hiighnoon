import { LAUNCH_DATE } from "@workspace/config";
import { prisma } from "@workspace/database";

/**
 * @typedef {object} Question
 * @property {string} id
 * @property {string} date `YYYY-MM-DD`, the date it's scheduled on.
 * @property {string} text
 */

/**
 * A room's host and its reveal, as stored.
 *
 * @typedef {object} RevealColumns
 * @property {string | null} hostId Its host's id, whether or not they still
 *   hold a place in it, or `null` once they're deleted.
 * @property {boolean} revealIsRunning
 * @property {string | null} revealAuthorId The author of the answer its
 *   reveal shows, or `null` while it shows none.
 * @property {boolean} revealIsAuthorRevealed
 * @property {number} revealVersion
 */

/**
 * A room as read, the same for every viewer. It holds every answer's text, so
 * it must never reach a browser as it is: iicebreaker's viewer function decides
 * who reads which answer.
 *
 * @typedef {RoomFields & RevealColumns} Room
 */

/**
 * @typedef {object} RoomFields
 * @property {string} id
 * @property {string} code
 * @property {string} date `YYYY-MM-DD`, its creator's local date when they started it.
 * @property {Date} closesAt
 * @property {{ text: string }} question
 * @property {string | null} creatorId Its creator's id, whether or not they
 *   still hold a place in it, or `null` once they're deleted.
 * @property {{ player: { id: string, displayName: string | null }, answer: { text: string, isHidden: boolean, shownAt: Date | null } | null }[]} places
 *   Its players' places, in the order they joined, each with its answer, or
 *   `null` before one is given. `shownAt` is when the running reveal showed
 *   the answer, or `null` while it hasn't.
 */

/**
 * One of a player's rooms: an open room they hold a place in, as read for them.
 *
 * @typedef {object} PlayerRoom
 * @property {string} code
 * @property {Date} closesAt
 * @property {{ id: string, text: string }} question
 * @property {{ id: string, displayName: string | null } | null} creator With
 *   their current display name, or `null` once they're deleted.
 * @property {number} playerCount
 * @property {boolean} hasAnswered Whether the player has answered it.
 * @property {Date} joinedAt When the player joined it.
 */

/**
 * @typedef {object} PlayerRooms
 * @property {PlayerRoom[]} rooms The rooms open at the moment read, in no
 *   particular order.
 * @property {Date | null} latestAnswerAt When the most recently given of the
 *   player's answers was first saved, in any room they're still in, open or
 *   closed, or `null` without one.
 */

/** Selects a room's {@link RevealColumns}. */
export const REVEAL_COLUMNS = {
  hostId: true,
  revealIsRunning: true,
  revealAuthorId: true,
  revealIsAuthorRevealed: true,
  revealVersion: true,
};

/**
 * iicebreaker's scheduled dates from the launch date on, sorted. Rows dated
 * before the launch date stay in the table, but no player is shown them.
 *
 * @returns {Promise<string[]>} `YYYY-MM-DD` dates.
 */
export async function findScheduledQuestionDates() {
  const questions = await prisma.iicebreakerQuestion.findMany({
    where: { date: { gte: LAUNCH_DATE } },
    select: { date: true },
    orderBy: { date: "asc" },
  });
  return questions.map(({ date }) => date);
}

/**
 * @param {string} date `YYYY-MM-DD`.
 * @returns {Promise<Question | null>}
 */
export async function findQuestionByDate(date) {
  return prisma.iicebreakerQuestion.findUnique({
    where: { date },
    select: { id: true, date: true, text: true },
  });
}

/**
 * The room with `code`, with its players' current display names, or `null`.
 *
 * @param {string} code A room code, in lowercase.
 * @returns {Promise<Room | null>}
 */
export async function findRoomByCode(code) {
  return prisma.iicebreakerRoom.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      date: true,
      closesAt: true,
      question: { select: { text: true } },
      creatorId: true,
      ...REVEAL_COLUMNS,
      places: {
        orderBy: [{ joinedAt: "asc" }, { playerId: "asc" }],
        select: {
          player: { select: { id: true, displayName: true } },
          answer: { select: { text: true, isHidden: true, shownAt: true } },
        },
      },
    },
  });
}

/**
 * The rooms `playerId` holds a place in that are open at `moment`, and when
 * they last answered. Both reads start from the player's places, which are
 * indexed by player, since answers have no index that starts with it.
 *
 * @param {string | null} playerId The player's id, or `null` for nobody, who
 *   has no places and costs no read.
 * @param {Date} moment
 * @returns {Promise<PlayerRooms>}
 */
export async function findPlayerRooms(playerId, moment) {
  if (!playerId) return { rooms: [], latestAnswerAt: null };

  const [openPlaces, latestAnsweredPlace] = await Promise.all([
    prisma.iicebreakerPlace.findMany({
      where: { playerId, room: { closesAt: { gt: moment } } },
      select: {
        joinedAt: true,
        answer: { select: { playerId: true } },
        room: {
          select: {
            code: true,
            closesAt: true,
            question: { select: { id: true, text: true } },
            creator: { select: { id: true, displayName: true } },
            // Counted from the places themselves: `_count` makes Prisma group
            // every place in the table, not only these rooms'.
            places: { select: { playerId: true } },
          },
        },
      },
    }),
    prisma.iicebreakerPlace.findFirst({
      where: { playerId, answer: { isNot: null } },
      orderBy: { answer: { createdAt: "desc" } },
      select: { answer: { select: { createdAt: true } } },
    }),
  ]);

  return {
    rooms: openPlaces.map(({ joinedAt, answer, room }) => ({
      code: room.code,
      closesAt: room.closesAt,
      question: room.question,
      creator: room.creator,
      playerCount: room.places.length,
      hasAnswered: answer !== null,
      joinedAt,
    })),
    latestAnswerAt: latestAnsweredPlace?.answer.createdAt ?? null,
  };
}
