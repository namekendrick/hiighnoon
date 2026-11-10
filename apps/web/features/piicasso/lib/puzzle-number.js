import { LAUNCH_DATE } from "@workspace/config";
import { daysBetween } from "@workspace/content";

/**
 * The number of the puzzle on `date`, counted in days from the hub's launch
 * date, which is #1. It follows the date alone, so every player on a puzzle
 * sees the same number, whatever their time zone.
 *
 * @param {string} date `YYYY-MM-DD`, the puzzle's date.
 * @returns {number}
 */
export function puzzleNumberOf(date) {
  return daysBetween(LAUNCH_DATE, date) + 1;
}
