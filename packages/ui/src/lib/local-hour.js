/**
 * A time of day as hours since local midnight, fractional, from 0 up to 24:
 * 1:30 pm is 13.5.
 *
 * @typedef {number} LocalHour
 */

const NOON = 12;

/**
 * @param {Date} date
 * @returns {LocalHour}
 */
export function localHourAt(date) {
  return date.getHours() + date.getMinutes() / 60;
}

/**
 * Noon stands in for an hour that isn't known yet, as on the server, which
 * can't read the player's clock.
 *
 * @param {LocalHour | null} hour
 * @returns {LocalHour}
 */
export function hourOrNoon(hour) {
  return hour ?? NOON;
}
