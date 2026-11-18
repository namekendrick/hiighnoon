import { daysBetween, latestStartedDate } from "./dates.js";

/** @typedef {import("./dates.js").CalendarDate} CalendarDate */

/** A runway shorter than this many days warns. */
export const RUNWAY_WARNING_DAYS = 30;

/**
 * @typedef {object} Runway
 * @property {number} days The dates from today's date in UTC+14 through `lastDate`, counting both, or 0 once the schedule has run out.
 * @property {CalendarDate | null} lastDate The schedule's last date, or null when it's empty.
 * @property {"ok" | "warn"} verdict
 */

/**
 * @param {{ date: CalendarDate }[]} entries A schedule's entries, sorted by date.
 * @param {Date} moment
 * @returns {Runway}
 */
export function runwayOf(entries, moment) {
  const lastDate = entries[entries.length - 1]?.date ?? null;
  const days =
    lastDate === null
      ? 0
      : Math.max(0, daysBetween(latestStartedDate(moment), lastDate) + 1);

  return {
    days,
    lastDate,
    verdict: days < RUNWAY_WARNING_DAYS ? "warn" : "ok",
  };
}
