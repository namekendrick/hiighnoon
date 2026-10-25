import { daysBetween } from "./dates.js";

/** @typedef {import("./dates.js").CalendarDate} CalendarDate */

/**
 * The date whose entry a player on `localDate` sees. Before the first date, as
 * before launch, that's the first, and past the last the entries repeat in
 * turn from the first.
 *
 * @param {CalendarDate} localDate
 * @param {CalendarDate[]} dates A game's scheduled dates, sorted.
 * @returns {CalendarDate | null} Null when no dates are scheduled.
 */
export function entryDateFor(localDate, dates) {
  if (dates.length === 0) return null;

  const first = dates[0];
  const last = dates[dates.length - 1];
  if (localDate < first) return first;
  if (localDate > last) {
    return dates[(daysBetween(last, localDate) - 1) % dates.length];
  }
  return dates.findLast((date) => date <= localDate);
}
