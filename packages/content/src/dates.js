const DAY_MS = 86_400_000;
const EARLIEST_UTC_OFFSET_MS = 14 * 3_600_000;
const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A date written `YYYY-MM-DD`, with no time or time zone.
 *
 * @typedef {string} CalendarDate
 */

/**
 * @param {CalendarDate} date
 * @returns {number} Whole days since 1970-01-01, or NaN when the text doesn't parse.
 */
function dayNumber(date) {
  return Date.parse(`${date}T00:00:00Z`) / DAY_MS;
}

/**
 * @param {number} day Whole days since 1970-01-01.
 * @returns {CalendarDate}
 */
function dateOfDayNumber(day) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/**
 * @param {CalendarDate} date
 * @param {number} days
 * @returns {CalendarDate} The date `days` later, or earlier when negative.
 */
export function addDays(date, days) {
  return dateOfDayNumber(dayNumber(date) + days);
}

/**
 * @param {CalendarDate} from
 * @param {CalendarDate} to
 * @returns {number} Whole calendar days from `from` to `to`, negative when `to` comes first.
 */
export function daysBetween(from, to) {
  return dayNumber(to) - dayNumber(from);
}

/**
 * The dates in words, with each run of consecutive dates folded into a range,
 * as in `2027-01-04 through 2027-01-06, 2027-01-09`.
 *
 * @param {CalendarDate[]} dates Sorted.
 * @returns {string}
 */
export function describeDates(dates) {
  /** @type {{ first: CalendarDate, last: CalendarDate }[]} */
  const runs = [];
  for (const date of dates) {
    const run = runs.at(-1);
    if (run && addDays(run.last, 1) === date) run.last = date;
    else runs.push({ first: date, last: date });
  }
  return runs
    .map(({ first, last }) =>
      first === last ? first : `${first} through ${last}`,
    )
    .join(", ");
}

/**
 * The latest date that has begun anywhere: today's date in UTC+14, the
 * earliest time zone, which keeps no daylight saving time.
 *
 * @param {Date} moment
 * @returns {CalendarDate}
 */
export function latestStartedDate(moment) {
  return new Date(moment.getTime() + EARLIEST_UTC_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * Whether `text` is a CalendarDate that exists.
 *
 * @param {string} text
 * @returns {boolean}
 */
export function isCalendarDate(text) {
  if (!CALENDAR_DATE.test(text)) return false;
  const day = dayNumber(text);
  return !Number.isNaN(day) && dateOfDayNumber(day) === text;
}
