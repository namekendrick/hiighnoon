/**
 * Writes a puzzle as its date's file in piicasso's schedule, replacing any
 * file the date has. It throws when the schedule refuses the puzzle, which
 * leaves the schedule as it was.
 *
 * @param {import("./services/index.js").Schedule} schedule
 * @param {import("./generate.js").Puzzle} puzzle
 * @returns {Promise<void>}
 */
export async function schedulePuzzle(schedule, { date, phrase, paintings }) {
  const { problems } = await schedule.write({
    date,
    fields: {
      phrase,
      paintings: paintings.map(({ imageUrl, artist, style }) => ({
        imageUrl,
        artist,
        style,
      })),
    },
  });
  if (problems.length > 0) {
    const reasons = problems.map(({ path, message }) => `${path}: ${message}`);
    throw new Error(`The content check refused it: ${reasons.join("; ")}`);
  }
}
