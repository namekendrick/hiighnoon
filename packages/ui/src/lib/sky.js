/** @type {[hour: number, top: string, horizon: string][]} */
const STOPS = [
  [0, "#0d1633", "#1c2b5a"],
  [5, "#262c60", "#f29e7c"],
  [7, "#79b4ff", "#ffd8b8"],
  [10, "#5aaeff", "#d6ecff"],
  [12, "#3c97ff", "#cde8ff"],
  [15, "#56a6ff", "#dfeeff"],
  [17.5, "#6c7fd8", "#ffc58e"],
  [19.5, "#3a3d7c", "#ff8e6a"],
  [21, "#121b3d", "#2b3a72"],
];

const [, midnightTop, midnightHorizon] = STOPS[0];
const DAY = [...STOPS, [24, midnightTop, midnightHorizon]];

/**
 * @param {string} from A `#rrggbb` colour.
 * @param {string} to A `#rrggbb` colour.
 * @param {number} t 0 gives `from`, 1 gives `to`.
 * @returns {string} The `#rrggbb` colour between them, channel by channel.
 */
function mix(from, to, t) {
  const channels = [1, 3, 5].map((at) => {
    const a = parseInt(from.slice(at, at + 2), 16);
    const b = parseInt(to.slice(at, at + 2), 16);
    return Math.round(a + (b - a) * t)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/**
 * The sky's colours at a local hour: exact at each stop, and blended linearly
 * in sRGB between neighbouring stops. After 21 it blends towards the midnight
 * colours, reaching them at 24.
 *
 * @param {number} hour Fractional. An hour outside 0 to 24 wraps into the day,
 *   so 25 gives 1 am's colours and -1 gives 11 pm's.
 * @returns {{ top: string, horizon: string }} `#rrggbb` colours for the top
 *   of the sky and the horizon.
 */
export function skyAt(hour) {
  const dayHour = ((hour % 24) + 24) % 24;
  const end = DAY.findIndex(([at], index) => index > 0 && at >= dayHour);
  const [startHour, startTop, startHorizon] = DAY[end - 1];
  const [endHour, endTop, endHorizon] = DAY[end];
  const t = (dayHour - startHour) / (endHour - startHour);

  return {
    top: mix(startTop, endTop, t),
    horizon: mix(startHorizon, endHorizon, t),
  };
}
