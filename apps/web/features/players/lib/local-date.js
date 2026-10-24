import { isTimeZone } from "@/features/players/lib/time-zone";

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
 * @param {import("@/features/players/lib/player-from-session").Player | null} player
 * @param {Date} [moment]
 * @returns {string}
 */
export function localDateOf(player, moment = new Date()) {
  const timeZone = player?.timeZone;
  return calendarDateIn(isTimeZone(timeZone) ? timeZone : "UTC", moment);
}
