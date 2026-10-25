import { isTimeZone } from "@/features/players/lib/time-zone";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 */

export const DAY_MS = 86_400_000;

/**
 * The calendar date, as `YYYY-MM-DD`, in `timeZone` at `moment`.
 *
 * @param {string} timeZone An IANA time zone name.
 * @param {Date} moment
 * @returns {string}
 */
export function calendarDateIn(timeZone, moment) {
  // Built from the parts, because a locale's own date format, such as en-CA's
  // `YYYY-MM-DD`, can change with the platform's locale data.
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(moment);
  const part = (type) => parts.find((entry) => entry.type === type).value;

  return `${part("year")}-${part("month")}-${part("day")}`;
}

/**
 * A player's local date at `moment`, as `YYYY-MM-DD`: the calendar date in
 * their time zone, or in UTC until their browser has reported a usable one.
 * Nobody gets the date in UTC.
 *
 * @param {Player | null} player
 * @param {Date} [moment]
 * @returns {string}
 */
export function localDateOf(player, moment = new Date()) {
  return calendarDateIn(timeZoneOf(player), moment);
}

/**
 * The moment `date` ends for a player: the first instant whose calendar date
 * in their time zone is later, in UTC until their browser has reported a
 * usable one.
 *
 * @param {Player} player
 * @param {string} date `YYYY-MM-DD`.
 * @returns {Date}
 */
export function endOfLocalDate(player, date) {
  const timeZone = timeZoneOf(player);

  // A binary search between the instants a day either side of the date's end
  // in UTC. Every zone is less than a day from UTC, so the date hasn't ended
  // at the first and has at the second, and in between the calendar date only
  // moves forward, whether the clocks skip an hour, repeat one or skip
  // midnight.
  let notEnded = Date.parse(`${date}T00:00:00Z`);
  let ended = notEnded + 2 * DAY_MS;
  while (ended - notEnded > 1) {
    const middle = Math.floor((notEnded + ended) / 2);
    if (calendarDateIn(timeZone, new Date(middle)) > date) ended = middle;
    else notEnded = middle;
  }
  return new Date(ended);
}

/**
 * @param {Player | null} player
 * @returns {string} Their time zone, or UTC until their browser has reported a usable one.
 */
function timeZoneOf(player) {
  const timeZone = player?.timeZone;
  return isTimeZone(timeZone) ? timeZone : "UTC";
}
