import "server-only";

import { entryDateFor } from "@workspace/content";
import {
  findQuestionByDate,
  findScheduledQuestionDates,
} from "@workspace/database/queries/iicebreaker";

import { localDateOf } from "@/features/players/lib/local-date";

/**
 * The local date it is at `moment` for `player`, and the question they see on
 * it, or `null` while iicebreaker has no questions. Both come from one reading
 * of the clock, so a room started from them can't get one date's question and
 * the next date's date.
 *
 * @param {import("@/features/players/lib/player-from-session").Player | null} player
 * @param {Date} [moment]
 * @returns {Promise<{ localDate: string, question: import("@workspace/database/queries/iicebreaker").Question | null }>}
 */
export async function getTodaysQuestion(player, moment = new Date()) {
  const localDate = localDateOf(player, moment);
  const date = entryDateFor(localDate, await findScheduledQuestionDates());
  return { localDate, question: date ? await findQuestionByDate(date) : null };
}
