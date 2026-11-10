import { LAUNCH_DATE } from "@workspace/config";
import { readSchedule } from "@workspace/content";

import { planPaintings } from "./artists.js";
import { PIICASSO } from "./content-type.js";
import { datesForNewPuzzles } from "./dates.js";
import { writeImagePrompts } from "./image-prompts.js";
import { paintAll } from "./painting.js";
import { refusePhrases } from "./phrases.js";
import { planRemake } from "./remaking.js";
import { schedulePuzzle } from "./scheduling.js";
import { deleteUploads, storePaintings } from "./storing.js";
import { suggestPhrases } from "./suggestions.js";

/**
 * @typedef {import("@workspace/content").CalendarDate} CalendarDate
 * @typedef {import("./artists.js").ArtistAndStyle} ArtistAndStyle
 * @typedef {import("./artists.js").PaintingPlan} PaintingPlan
 * @typedef {import("./takes.js").Take} Take
 * @typedef {import("./random.js").RandomSource} RandomSource
 * @typedef {import("./services/index.js").Services} Services
 */

/**
 * What stopped a run before it made every puzzle:
 * - `schedule`: piicasso's schedule has problems, so it made nothing.
 * - `phrases`: phrases it refused, before making anything.
 * - `suggestions`: the language model's suggestions fell short of the count,
 *   so it made nothing. `refusals` are the suggestions it refused, and
 *   `error`, when set, is how the language model failed.
 * - `remake`: the date to re-make has started, so players may be on its
 *   puzzle, or it has no puzzle. It made nothing.
 * - `puzzle`: a puzzle failed with `error`, after the puzzles before it were
 *   made. Its file isn't written, and its uploads are deleted, but for
 *   `undeleted`.
 *
 * @typedef {{ kind: "schedule", problems: import("@workspace/content").Problem[] }
 *   | { kind: "phrases", refusals: import("./phrases.js").Refusal[] }
 *   | { kind: "suggestions", refusals: import("./phrases.js").Refusal[], error?: unknown }
 *   | { kind: "remake", date: CalendarDate, reason: "started" | "no puzzle" }
 *   | { kind: "puzzle", date: CalendarDate, phrase: string, error: unknown, undeleted: string[] }} Failure
 */

/**
 * A step of a run, reported as it happens: a puzzle begun, and each of its
 * paintings, counted from 1, made and checked for writing on each attempt,
 * then stored.
 *
 * @typedef {{ step: "puzzle", date: CalendarDate, phrase: string }
 *   | ({ step: "painted", date: CalendarDate, painting: number, attempt: number } & PaintingPlan)
 *   | { step: "checked", date: CalendarDate, painting: number, writing: string[] }
 *   | { step: "stored", date: CalendarDate, painting: number, url: string }} Progress
 */

/**
 * A puzzle a run made. A painting that a re-make left alone has no take or
 * image prompt, which entries don't store.
 *
 * @typedef {object} Puzzle
 * @property {CalendarDate} date
 * @property {string} phrase
 * @property {(ArtistAndStyle & { imageUrl: string, take?: Take, imagePrompt?: string })[]} paintings
 */

/**
 * A puzzle to make on `date`. `paintings` holds, in the puzzle's order, the
 * plan for each painting to make and each painting it keeps as it is.
 * Without it, all three are planned at random.
 *
 * @typedef {object} PuzzleToMake
 * @property {CalendarDate} date
 * @property {string} phrase
 * @property {(PaintingPlan | Puzzle["paintings"][number])[]} [paintings]
 */

/**
 * @param {PuzzleToMake} puzzle
 * @param {object} run
 * @param {RandomSource} run.random
 * @param {Services} run.services
 * @param {string[]} run.uploads Gets each upload's URL as soon as it's made,
 *   so that a failure at any later step can delete it.
 * @param {(progress: Progress) => void} run.report
 * @returns {Promise<Puzzle>}
 */
async function makePuzzle(
  { date, phrase, paintings },
  { random, services, uploads, report },
) {
  const planned = paintings ?? planPaintings(random);
  const toMake = planned.flatMap((painting, index) =>
    "imageUrl" in painting ? [] : [{ number: index + 1, plan: painting }],
  );
  const plans = toMake.map(({ plan }) => plan);
  const imagePrompts = await writeImagePrompts(
    services.languageModel,
    phrase,
    plans,
  );
  const painted = await paintAll(
    services,
    toMake.map(({ number }, index) => ({
      number,
      imagePrompt: imagePrompts[index],
    })),
    {
      onPainted: (number, attempt) =>
        report({
          step: "painted",
          date,
          painting: number,
          attempt,
          ...planned[number - 1],
        }),
      onChecked: (number, writing) =>
        report({ step: "checked", date, painting: number, writing }),
    },
  );
  const imageUrls = await storePaintings(
    services.storage,
    { phrase, paintings: painted },
    {
      random,
      uploads,
      onStored: (index, url) =>
        report({ step: "stored", date, painting: toMake[index].number, url }),
    },
  );
  const made = new Map(
    toMake.map(({ number, plan }, index) => [
      number,
      { imageUrl: imageUrls[index], ...plan, imagePrompt: imagePrompts[index] },
    ]),
  );
  const finished = planned.map(
    (painting, index) => made.get(index + 1) ?? painting,
  );
  await schedulePuzzle(services.schedule, {
    date,
    phrase,
    paintings: finished,
  });
  return { date, phrase, paintings: finished };
}

/**
 * Makes each puzzle in turn, and stops at the first that fails, deleting
 * what it uploaded.
 *
 * @param {PuzzleToMake[]} wanted
 * @param {object} run
 * @param {RandomSource} run.random
 * @param {Services} run.services
 * @param {(progress: Progress) => void} run.report
 * @returns {Promise<{ puzzles: Puzzle[], failure: Failure | null }>}
 */
async function makePuzzles(wanted, { random, services, report }) {
  /** @type {Puzzle[]} */
  const puzzles = [];
  for (const puzzle of wanted) {
    const { date, phrase } = puzzle;
    report({ step: "puzzle", date, phrase });
    /** @type {string[]} */
    const uploads = [];
    try {
      puzzles.push(
        await makePuzzle(puzzle, { random, services, uploads, report }),
      );
    } catch (error) {
      const undeleted = await deleteUploads(services.storage, uploads);
      return {
        puzzles,
        failure: { kind: "puzzle", date, phrase, error, undeleted },
      };
    }
  }
  return { puzzles, failure: null };
}

/**
 * The generator's core: makes a piicasso puzzle from each of the author's
 * phrases, or from each of the language model's suggestions, on the dates
 * after the schedule's last, or re-makes a puzzle whose date hasn't started.
 * It asks nothing of a service while the schedule has problems or a phrase of
 * the author's or a re-make is refused, makes nothing while the suggestions
 * fall short, and stops at the first puzzle that fails.
 *
 * @param {object} run
 * @param {import("@workspace/content").ScheduleFile[]} run.files piicasso's
 *   schedule files, named from its folder.
 * @param {Date} run.moment
 * @param {RandomSource} run.random
 * @param {string[]} [run.phrases] The author's, one puzzle each, in order.
 * @param {number} [run.count] In place of `phrases`, how many puzzles to make
 *   from the language model's suggestions.
 * @param {import("./remaking.js").Remake} [run.remake] In place of `phrases`
 *   and `count`, a puzzle to re-make, whose file is rewritten in place and
 *   whose old paintings stay in storage, since a deploy may show them.
 * @param {Services} run.services
 * @param {(progress: Progress) => void} [run.report]
 * @returns {Promise<{ puzzles: Puzzle[], failure: Failure | null }>} The
 *   puzzles made, and what stopped the run before it made every one.
 */
export async function generatePuzzles({
  files,
  moment,
  random,
  phrases,
  count,
  remake,
  services,
  report = () => {},
}) {
  const { entries, problems } = readSchedule(PIICASSO, files, {
    launchDate: LAUNCH_DATE,
  });
  if (problems.length > 0) {
    return { puzzles: [], failure: { kind: "schedule", problems } };
  }

  if (remake) {
    const planned = planRemake(remake, entries, moment, random);
    if ("failure" in planned) return { puzzles: [], failure: planned.failure };
    return makePuzzles([planned.puzzle], { random, services, report });
  }

  if (count === undefined) {
    const refusals = refusePhrases(phrases, entries);
    if (refusals.length > 0) {
      return { puzzles: [], failure: { kind: "phrases", refusals } };
    }
  } else {
    const suggestions = await suggestPhrases(
      services.languageModel,
      entries,
      count,
    );
    if (suggestions.phrases.length < count) {
      const { refusals, error } = suggestions;
      return {
        puzzles: [],
        failure: { kind: "suggestions", refusals, error },
      };
    }
    phrases = suggestions.phrases;
  }

  const dates = datesForNewPuzzles(entries, moment, phrases.length);

  return makePuzzles(
    phrases.map((phrase, index) => ({ date: dates[index], phrase })),
    { random, services, report },
  );
}
