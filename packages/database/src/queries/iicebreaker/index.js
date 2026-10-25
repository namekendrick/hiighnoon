import { LAUNCH_DATE } from "@workspace/config";
import { prisma } from "@workspace/database";

/**
 * @typedef {object} Question
 * @property {string} id
 * @property {string} date `YYYY-MM-DD`, the date it's scheduled on.
 * @property {string} text
 */

/**
 * A room as read for one viewer.
 *
 * @typedef {object} Room
 * @property {string} id
 * @property {string} code
 * @property {string} date `YYYY-MM-DD`, its creator's local date when they started it.
 * @property {Date} closesAt
 * @property {{ text: string }} question
 * @property {{ player: { id: string, displayName: string | null }, answer: { text: string | null } | null }[]} places
 *   Its players' places, in the order they joined, each with its answer, or
 *   `null` before one is given. Only the viewer's own answer is read with its
 *   text: everyone else's text is `null`.
 */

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
 * The room with `code` as read for `viewerId`, with its players' current
 * display names, or `null`.
 *
 * @param {string} code A room code, in lowercase.
 * @param {string | null} viewerId The viewing player's id, or `null` for nobody.
 * @returns {Promise<Room | null>}
 */
export async function findRoomByCode(code, viewerId) {
  const [room, viewerAnswer] = await Promise.all([
    prisma.iicebreakerRoom.findUnique({
      where: { code },
      select: {
        id: true,
        code: true,
        date: true,
        closesAt: true,
        question: { select: { text: true } },
        places: {
          orderBy: [{ joinedAt: "asc" }, { playerId: "asc" }],
          select: {
            player: { select: { id: true, displayName: true } },
            answer: { select: { playerId: true } },
          },
        },
      },
    }),
    viewerId
      ? prisma.iicebreakerAnswer.findFirst({
          where: { playerId: viewerId, place: { room: { code } } },
          select: { text: true },
        })
      : null,
  ]);
  if (!room) return null;

  return {
    ...room,
    places: room.places.map(({ player, answer }) => ({
      player,
      answer: player.id === viewerId ? viewerAnswer : answer && { text: null },
    })),
  };
}
