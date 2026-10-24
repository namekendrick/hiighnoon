const MINUTE = 60_000;

/**
 * How many of `games` are live today, such as "2 games today", or null while
 * none is.
 *
 * @param {import("@/features/games/lib/registry").Game[]} games
 * @returns {string | null}
 */
export function gamesToday(games) {
  const liveCount = games.filter((game) => game.live).length;
  if (liveCount === 0) return null;

  return `${liveCount} ${liveCount === 1 ? "game" : "games"} today`;
}

/**
 * How long from `now` until the next local date begins in the browser's time
 * zone, such as "11h 56m". A part-minute counts as a whole one, so the
 * countdown and the time label add up to midnight.
 *
 * @param {Date} now
 * @returns {string}
 */
export function untilNextDate(now) {
  const nextDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  const minutes = Math.ceil((nextDate.getTime() - now.getTime()) / MINUTE);

  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
