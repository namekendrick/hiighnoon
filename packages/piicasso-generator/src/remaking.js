import { latestStartedDate } from "@workspace/content";

import { planPaintingInPlace, planPaintings } from "./artists.js";
import { refusePhrases } from "./phrases.js";

/**
 * @typedef {import("@workspace/content").CalendarDate} CalendarDate
 * @typedef {import("@workspace/content").Entry} Entry
 * @typedef {import("./takes.js").Take} Take
 * @typedef {import("./generate.js").Failure} Failure
 * @typedef {import("./generate.js").Puzzle} Puzzle
 * @typedef {import("./generate.js").PuzzleToMake} PuzzleToMake
 * @typedef {import("./random.js").RandomSource} RandomSource
 */

/**
 * A puzzle to re-make: all three of its paintings, keeping its phrase unless
 * given a new one, or only `painting`, counted from 1, with `take`, which the
 * author names because entries don't store takes.
 *
 * @typedef {{ date: CalendarDate, phrase?: string, painting?: undefined }
 *   | { date: CalendarDate, phrase?: undefined, painting: number, take: Take }} Remake
 */

/**
 * What a re-make makes, or why it's refused. Its phrase is checked like any
 * of the author's, against every other date's, so keeping it is no repeat.
 *
 * @param {Remake} remake
 * @param {Entry[]} entries piicasso's schedule.
 * @param {Date} moment
 * @param {RandomSource} random
 * @returns {{ puzzle: PuzzleToMake } | { failure: Failure }}
 */
export function planRemake(remake, entries, moment, random) {
  const { date, phrase } = remake;
  if (date <= latestStartedDate(moment)) {
    return { failure: { kind: "remake", date, reason: "started" } };
  }
  const entry = entries.find((entry) => entry.date === date);
  if (!entry) return { failure: { kind: "remake", date, reason: "no puzzle" } };
  const remade = phrase ?? /** @type {string} */ (entry.fields.phrase);
  const refusals = refusePhrases(
    [remade],
    entries.filter((other) => other !== entry),
  );
  if (refusals.length > 0) return { failure: { kind: "phrases", refusals } };

  const kept = /** @type {Puzzle["paintings"]} */ (entry.fields.paintings);
  if (remake.painting === undefined) {
    return {
      puzzle: { date, phrase: remade, paintings: planPaintings(random, kept) },
    };
  }

  return {
    puzzle: {
      date,
      phrase: remade,
      paintings: kept.with(
        remake.painting - 1,
        planPaintingInPlace(kept, remake.take, random),
      ),
    },
  };
}
