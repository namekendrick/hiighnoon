import { LAUNCH_DATE } from "@workspace/config";
import { prisma } from "@workspace/database";

/**
 * @typedef {object} Question
 * @property {string} id
 * @property {string} date `YYYY-MM-DD`, the date it's scheduled on.
 * @property {string} text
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
