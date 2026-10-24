/**
 * @typedef {import("@workspace/ui/lib/local-hour").LocalHour} LocalHour
 */

/** @type {[before: LocalHour, greeting: string][]} */
const GREETINGS = [
  [5, "Up late?"],
  [11.5, "Good morning."],
  [12.5, "It's high noon."],
  [17, "Good afternoon."],
  [20.5, "Good evening."],
];

/**
 * The landing page's greeting at a local hour.
 *
 * @param {LocalHour} hour
 * @returns {string}
 */
export function greetingAt(hour) {
  return GREETINGS.find(([before]) => hour < before)?.[1] ?? "Night owl?";
}

/**
 * A local hour as a 12-hour clock reads it, such as "12:04 pm".
 *
 * @param {LocalHour} hour
 * @returns {string}
 */
export function clockTime(hour) {
  // Rounded rather than floored: a fractional hour rarely holds its minutes
  // exactly, and 4 minutes past noon, 12.0666…, would floor to 12:03.
  const minutes = Math.round(hour * 60);
  const hours = Math.floor(minutes / 60) % 24;
  const period = hours < 12 ? "am" : "pm";

  return `${hours % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${period}`;
}
