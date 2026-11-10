import "server-only";

import { entryDateFor } from "@workspace/content";
import {
  findProgress,
  findPuzzleByDate,
  findScheduledPuzzleDates,
} from "@workspace/database/queries/piicasso";

import { puzzleForPlayer } from "@/features/piicasso/lib/puzzle-for-player";
import { localDateOf } from "@/features/players/lib/local-date";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 */

/**
 * The local date it is at `moment` for `player`, and the puzzle they see on
 * it, or `null` while piicasso has no puzzles. Both come from one reading of
 * the clock, so they can't straddle the player's midnight.
 *
 * @param {Player | null} player
 * @param {Date} [moment]
 * @returns {Promise<{ localDate: string, puzzle: import("@workspace/database/queries/piicasso").Puzzle | null }>}
 */
export async function getTodaysPuzzle(player, moment = new Date()) {
  const localDate = localDateOf(player, moment);
  const date = entryDateFor(localDate, await findScheduledPuzzleDates());
  return { localDate, puzzle: date ? await findPuzzleByDate(date) : null };
}

/**
 * Today's puzzle as `player` sees it, with their progress, or `null` while
 * piicasso has no puzzles. A page reads it rather than the puzzle as read, so
 * no server component holds the phrase.
 *
 * @param {Player | null} player
 * @returns {Promise<import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle | null>}
 */
export async function getTodaysPuzzleForPlayer(player) {
  const { puzzle } = await getTodaysPuzzle(player);
  if (!puzzle) return null;

  return puzzleForPlayer(
    puzzle,
    await findProgress(puzzle.id, player?.id ?? null),
  );
}
