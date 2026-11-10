import { LAUNCH_DATE } from "@workspace/config";
import { prisma } from "@workspace/database";

/**
 * @typedef {object} Painting
 * @property {string} imageUrl An https URL on Vercel Blob's public storage.
 * @property {string} artist
 * @property {string} style
 */

/**
 * A puzzle as read. It holds the phrase, so it must never reach a browser as
 * it is: piicasso's `puzzleForPlayer` decides what a browser gets.
 *
 * @typedef {object} Puzzle
 * @property {string} id
 * @property {string} date `YYYY-MM-DD`, the date it's scheduled on.
 * @property {string} phrase As written.
 * @property {Painting[]} paintings Its three paintings, in order.
 */

/**
 * A player's progress on a puzzle, as stored.
 *
 * @typedef {object} Progress
 * @property {string[]} guesses The letters guessed, in order, in uppercase.
 * @property {number} strikes
 * @property {boolean | null} isSolved Once the puzzle has ended, whether the
 *   player solved it, and `null` while it's under way.
 */

/**
 * piicasso's scheduled dates from the launch date on, sorted. Rows dated
 * before the launch date stay in the table, but no player is shown them.
 *
 * @returns {Promise<string[]>} `YYYY-MM-DD` dates.
 */
export async function findScheduledPuzzleDates() {
  const puzzles = await prisma.piicassoPuzzle.findMany({
    where: { date: { gte: LAUNCH_DATE } },
    select: { date: true },
    orderBy: { date: "asc" },
  });
  return puzzles.map(({ date }) => date);
}

/**
 * @param {string} date `YYYY-MM-DD`.
 * @returns {Promise<Puzzle | null>}
 */
export async function findPuzzleByDate(date) {
  const puzzle = await prisma.piicassoPuzzle.findUnique({
    where: { date },
    select: { id: true, date: true, phrase: true, paintings: true },
  });
  // The content load writes only paintings piicasso's content type accepts,
  // so the JSON column holds a list of them.
  return /** @type {Puzzle | null} */ (puzzle);
}

/**
 * @param {string} puzzleId
 * @param {string | null} playerId `null` for nobody, which costs no read.
 * @returns {Promise<Progress | null>} `null` before the player's first guess.
 */
export async function findProgress(puzzleId, playerId) {
  if (!playerId) return null;

  return prisma.piicassoProgress.findUnique({
    where: { puzzleId_playerId: { puzzleId, playerId } },
    select: { guesses: true, strikes: true, isSolved: true },
  });
}

/**
 * Whether a player has progress on any puzzle, which they have from their
 * first guess.
 *
 * @param {string | null} playerId `null` for nobody, which costs no read.
 * @returns {Promise<boolean>}
 */
export async function hasAnyProgress(playerId) {
  if (!playerId) return false;

  const progress = await prisma.piicassoProgress.findFirst({
    where: { playerId },
    select: { puzzleId: true },
  });
  return progress !== null;
}
