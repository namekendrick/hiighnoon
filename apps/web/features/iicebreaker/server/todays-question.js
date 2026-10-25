import "server-only";

import { entryDateFor } from "@workspace/content";
import {
  findQuestionByDate,
  findScheduledQuestionDates,
} from "@workspace/database/queries/iicebreaker";

import { localDateOf } from "@/features/players/lib/local-date";
import { getCurrentPlayer } from "@/features/players/server/current-player";

/**
 * The question the current player sees on their local date today, or `null`
 * while iicebreaker has no questions.
 *
 * @returns {Promise<import("@workspace/database/queries/iicebreaker").Question | null>}
 */
export async function getTodaysQuestion() {
  const localDate = localDateOf(await getCurrentPlayer());
  const date = entryDateFor(localDate, await findScheduledQuestionDates());
  return date ? findQuestionByDate(date) : null;
}
