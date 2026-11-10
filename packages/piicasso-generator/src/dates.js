import { addDays, latestStartedDate } from "@workspace/content";

/**
 * The dates for new puzzles, one each, from the day after the schedule's
 * last, so the schedule never has a gap. An empty schedule starts on the
 * first date that hasn't started anywhere.
 *
 * @param {import("@workspace/content").Entry[]} entries piicasso's schedule,
 *   sorted by date.
 * @param {Date} moment
 * @param {number} count
 * @returns {import("@workspace/content").CalendarDate[]}
 */
export function datesForNewPuzzles(entries, moment, count) {
  const last = entries.at(-1)?.date ?? latestStartedDate(moment);
  return Array.from({ length: count }, (_, index) => addDays(last, index + 1));
}
