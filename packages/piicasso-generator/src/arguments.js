import { parseArgs } from "node:util";

import { isCalendarDate } from "@workspace/content";

import { DEFAULT_LANGUAGE_MODEL } from "./services/language-model.js";
import {
  DEFAULT_IMAGE_MODEL,
  DEFAULT_IMAGE_QUALITY,
} from "./services/painter.js";
import { TAKES } from "./takes.js";

/**
 * @typedef {import("./remaking.js").Remake} Remake
 * @typedef {import("./takes.js").Take} Take
 */

const TAKE_NAMES = new Intl.ListFormat("en-GB", {
  type: "disjunction",
}).format(Object.keys(TAKES));

export const USAGE = `Makes a piicasso puzzle from each phrase, in order, on the dates after the
schedule's last. With --count, the language model suggests the phrases. With
--remake, it re-makes a puzzle whose date hasn't started.

Usage:
  pnpm piicasso:generate "Time flies" "Break the ice"
  pnpm piicasso:generate --file phrases.txt
  pnpm piicasso:generate --count 7
  pnpm piicasso:generate --remake 2027-02-01 ["New phrase"]
  pnpm piicasso:generate --remake 2027-02-01 --painting 2 --take metaphor

Options:
  --file <path>              Read the phrases from a file, one per line. A
                             relative path starts from the repo's root.
  --count <number>           Make this many puzzles from phrases the language
                             model suggests, in place of phrases of your own.
  --remake <date>            Give the puzzle on this date three new paintings,
                             keeping its phrase unless you give a new one.
  --painting <number>        With --remake, re-make only this painting, 1, 2
                             or 3, keeping the other two and the phrase.
  --take <take>              With --painting, how it takes the phrase:
                             ${TAKE_NAMES}. The review page of
                             the run that made the puzzle shows each take.
  --language-model <model>   The OpenAI model that suggests the phrases,
                             writes the image prompts and checks the
                             paintings for writing.
                             Default: ${DEFAULT_LANGUAGE_MODEL}
  --image-model <model>      The OpenAI model that paints.
                             Default: ${DEFAULT_IMAGE_MODEL}
  --image-quality <quality>  The image model's quality. Default: ${DEFAULT_IMAGE_QUALITY}

OPENAI_API_KEY and BLOB_READ_WRITE_TOKEN come from apps/web/.env.`;

/**
 * A run the command line asks for. `file`, when set, names a file to read the
 * phrases from in place of `phrases`.
 *
 * @typedef {object} Request
 * @property {string[]} phrases
 * @property {string} [file]
 * @property {number} [count]
 * @property {Remake} [remake]
 * @property {string} languageModel
 * @property {string} imageModel
 * @property {string} imageQuality
 */

/** @param {string[]} args */
function parseCommandLine(args) {
  return parseArgs({
    // pnpm passes on a `--` typed before the arguments, after which parseArgs
    // would read every option as a phrase.
    args: args[0] === "--" ? args.slice(1) : args,
    options: {
      file: { type: "string" },
      count: { type: "string" },
      remake: { type: "string" },
      painting: { type: "string" },
      take: { type: "string" },
      "language-model": { type: "string", default: DEFAULT_LANGUAGE_MODEL },
      "image-model": { type: "string", default: DEFAULT_IMAGE_MODEL },
      "image-quality": { type: "string", default: DEFAULT_IMAGE_QUALITY },
      help: { type: "boolean", short: "h" },
    },
    allowPositionals: true,
  });
}

/**
 * @param {string} text
 * @returns {number | null} The count, or null unless it's a whole number from
 *   1 up.
 */
function parseCount(text) {
  return /^[1-9]\d*$/.test(text) ? Number(text) : null;
}

/**
 * The re-make the command line asks for, if any, or why it's refused.
 *
 * @param {ReturnType<typeof parseCommandLine>} command
 * @returns {{ remake?: Remake } | { problem: string }}
 */
function readRemake({ values, positionals }) {
  const { remake: date, painting, take } = values;
  if (take !== undefined && painting === undefined) {
    return { problem: "--take goes with --painting." };
  }
  if (painting !== undefined && date === undefined) {
    return { problem: "--painting goes with --remake." };
  }
  if (date === undefined) return {};
  if (values.file !== undefined || values.count !== undefined) {
    return { problem: "Give --remake without --file or --count." };
  }
  if (!isCalendarDate(date)) {
    return { problem: `--remake takes a date, as 2027-02-01, not "${date}".` };
  }
  if (painting === undefined) {
    return positionals.length > 1
      ? { problem: "Give a re-made puzzle one new phrase at most." }
      : { remake: { date, phrase: positionals[0] } };
  }
  if (!/^[123]$/.test(painting)) {
    return { problem: `--painting takes 1, 2 or 3, not "${painting}".` };
  }
  if (positionals.length > 0) {
    return {
      problem:
        "Re-making one painting keeps the phrase. To give a new one, re-make the whole puzzle.",
    };
  }
  if (take === undefined) {
    return {
      problem: `Re-making one painting needs its take: --take ${TAKE_NAMES}. The schedule doesn't keep takes, so find the painting's on the review page of the run that made it.`,
    };
  }
  if (!Object.hasOwn(TAKES, take)) {
    return { problem: `--take takes ${TAKE_NAMES}, not "${take}".` };
  }
  return {
    remake: {
      date,
      painting: Number(painting),
      take: /** @type {Take} */ (take),
    },
  };
}

/**
 * The run the command's arguments ask for, the problem with them, or `help`
 * for `--help`. It reads no file: a request's `file` is for its caller.
 *
 * @param {string[]} args
 * @returns {{ request: Request } | { help: true } | { problem: string }}
 */
export function readArguments(args) {
  let command;
  try {
    command = parseCommandLine(args);
  } catch (error) {
    return { problem: error.message };
  }
  const { values, positionals } = command;
  if (values.help) return { help: true };
  if (values.file !== undefined && positionals.length > 0) {
    return {
      problem: "Give the phrases as arguments or with --file, not both.",
    };
  }
  if (
    values.count !== undefined &&
    (values.file !== undefined || positionals.length > 0)
  ) {
    return { problem: "Give phrases of your own or --count, not both." };
  }
  const count =
    values.count === undefined ? undefined : parseCount(values.count);
  if (count === null) {
    return {
      problem: `--count takes a whole number from 1 up, not "${values.count}".`,
    };
  }
  const remaking = readRemake(command);
  if ("problem" in remaking) return remaking;

  return {
    request: {
      phrases: positionals,
      file: values.file,
      count,
      remake: remaking.remake,
      languageModel: values["language-model"],
      imageModel: values["image-model"],
      imageQuality: values["image-quality"],
    },
  };
}
