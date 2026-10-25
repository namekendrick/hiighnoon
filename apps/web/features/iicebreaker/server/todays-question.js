import "server-only";

import { entryDateFor } from "@workspace/content";
import {
  findQuestionByDate,
  findScheduledQuestionDates,
} from "@workspace/database/queries/iicebreaker";

import { localDateOf } from "@/features/players/lib/local-date";

/**
 * The local date it is now for `player`, and the question they see on it, or
 * `null` while iicebreaker has no questions. Both come from one reading of the
 * clock, so a room started from them can't get one date's question and the
 * next date's date.
 *
 * @param {import("@/features/players/lib/player-from-session").Player | null} player
 * @returns {Promise<{ localDate: string, question: import("@workspace/database/queries/iicebreaker").Question | null }>}
 */
export async function getTodaysQuestion(player) {
  const localDate = localDateOf(player);
  const date = entryDateFor(localDate, await findScheduledQuestionDates());
  return { localDate, question: date ? await findQuestionByDate(date) : null };
}
