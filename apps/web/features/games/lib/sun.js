import { clamp } from "@/features/games/lib/clamp";

/**
 * @typedef {import("@workspace/ui/lib/local-hour").LocalHour} LocalHour
 */

export const MORNING = 6;
export const EVENING = 18;
const QUARTER_HOUR = 15 / 60;

/** @type {Map<string, (hour: LocalHour) => LocalHour>} */
const KEY_MOVES = new Map([
  ["ArrowRight", (hour) => hour + QUARTER_HOUR],
  ["ArrowUp", (hour) => hour + QUARTER_HOUR],
  ["ArrowLeft", (hour) => hour - QUARTER_HOUR],
  ["ArrowDown", (hour) => hour - QUARTER_HOUR],
  ["PageUp", (hour) => hour + 1],
  ["PageDown", (hour) => hour - 1],
  ["Home", () => MORNING],
  ["End", () => EVENING],
]);

/**
 * How far along its arc the sun is at a local hour, from 6 am at the arc's
 * left end at 0, through noon at its top, to 6 pm at its right end at 1.
 * Outside those hours it rests at the evening end until midnight, then at the
 * morning end.
 *
 * @param {LocalHour} hour
 * @returns {number}
 */
export function sunProgress(hour) {
  return clamp((hour - MORNING) / (EVENING - MORNING), 0, 1);
}

/**
 * Half the angle an arc of a circle spans around the circle's centre, from
 * the arc's width and height: 90 for a semicircle, less for a shallower arc.
 *
 * @param {number} width From one end of the arc to the other.
 * @param {number} height From the line between its ends to its top.
 * @returns {number} Degrees.
 */
export function arcHalfSpan(width, height) {
  return (2 * Math.atan2(2 * height, width) * 180) / Math.PI;
}

/**
 * Where across its arc the sun sits at `progress`, from the arc's left end at
 * 0 to its right end at 1.
 *
 * @param {number} progress As `sunProgress` gives it.
 * @param {number} halfSpan As `arcHalfSpan` gives it.
 * @returns {number}
 */
export function sunAcross(progress, halfSpan) {
  const half = radians(halfSpan);

  return 0.5 - Math.sin(half * (1 - 2 * progress)) / (2 * Math.sin(half));
}

/**
 * The hour a drag shows with the pointer at `across`, the hour whose sun sits
 * straight above or below it. Past either end of the arc, it stops at 6 am or
 * 6 pm.
 *
 * @param {number} across From the arc's left end at 0 to its right end at 1.
 * @param {number} halfSpan As `arcHalfSpan` gives it.
 * @returns {LocalHour} On a whole minute, so the greeting changes on the same
 *   minute as the time label.
 */
export function hourAcross(across, halfSpan) {
  const half = radians(halfSpan);
  const reach = Math.sin(half);
  const fromTop = Math.asin(clamp((1 - 2 * across) * reach, -reach, reach));
  const progress = (1 - fromTop / half) / 2;
  const hour = MORNING + (EVENING - MORNING) * progress;

  return Math.round(hour * 60) / 60;
}

/**
 * @param {number} degrees
 * @returns {number}
 */
function radians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * The hour the sun shows after `key` is pressed while it shows `hour`. It
 * moves from where the sun sits, so at night the first step leaves the arc's
 * end, and it stops at 6 am and 6 pm.
 *
 * @param {LocalHour} hour
 * @param {string} key A `KeyboardEvent.key`.
 * @returns {LocalHour | null} Null for a key that doesn't move the sun.
 */
export function hourAfterKey(hour, key) {
  const move = KEY_MOVES.get(key);
  if (!move) return null;

  return clamp(move(clamp(hour, MORNING, EVENING)), MORNING, EVENING);
}
