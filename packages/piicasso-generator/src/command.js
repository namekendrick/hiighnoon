import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  readScheduleFilesFromDisk,
  writeEntryToDisk,
} from "@workspace/content/disk";

import { readArguments, USAGE } from "./arguments.js";
import { PIICASSO } from "./content-type.js";
import { generatePuzzles } from "./generate.js";
import { writeReviewPage } from "./review-page.js";
import { createLanguageModel } from "./services/language-model.js";
import { createPainter } from "./services/painter.js";
import { createStorage } from "./services/storage.js";
import { TAKES } from "./takes.js";

/**
 * @typedef {import("./generate.js").Failure} Failure
 * @typedef {import("./generate.js").Progress} Progress
 * @typedef {import("./generate.js").Puzzle} Puzzle
 * @typedef {import("./remaking.js").Remake} Remake
 */

const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const ENV_FILE = path.join(REPO_ROOT, "apps/web/.env");

/**
 * @param {string} file
 * @returns {Promise<string[]>} Each line that isn't blank, without the spaces
 *   around it.
 */
async function readPhrasesFile(file) {
  const contents = await readFile(path.resolve(REPO_ROOT, file), "utf8");
  return contents
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/**
 * The generator's keys, from the web app's env file. A variable already set
 * keeps its value, and a missing file leaves the keys missing.
 */
function readKeys() {
  try {
    process.loadEnvFile(ENV_FILE);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  return {
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  };
}

/** @param {unknown} error */
function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}

/** @param {Progress} progress */
function printProgress(progress) {
  if (progress.step === "puzzle") {
    console.log(`\n${progress.date}: "${progress.phrase}"`);
  } else if (progress.step === "painted") {
    const { painting, attempt, artist, style, take } = progress;
    const made = attempt === 1 ? "made" : `made again, try ${attempt}`;
    console.log(
      `  ✔ Painting ${painting} ${made}: ${artist}, ${style}, taking the phrase ${TAKES[take].wording}`,
    );
  } else if (progress.step === "checked") {
    const { painting, writing } = progress;
    console.log(
      writing.length === 0
        ? `  ✔ Painting ${painting} checked: no writing`
        : `  ✖ Painting ${painting} holds writing: ${writing.join("; ")}`,
    );
  } else {
    console.log(`  ✔ Painting ${progress.painting} stored: ${progress.url}`);
  }
}

/** @param {import("./phrases.js").Refusal[]} refusals */
function printRefusals(refusals) {
  for (const { phrase, reasons } of refusals) {
    for (const reason of reasons) console.log(`✖ "${phrase}": ${reason}`);
  }
}

/**
 * @param {Failure} failure
 * @param {Remake} [remake] What the run re-made, if it was a re-make.
 */
function printFailure(failure, remake) {
  if (failure.kind === "schedule") {
    for (const { path: where, message } of failure.problems) {
      console.log(`✖ ${where}: ${message}`);
    }
    console.log(
      "Nothing was made, because piicasso's schedule has problems. Fix them, then run the command again.",
    );
  } else if (failure.kind === "phrases") {
    printRefusals(failure.refusals);
    console.log(
      "Nothing was made. Change or drop these phrases, then run the command again.",
    );
  } else if (failure.kind === "suggestions") {
    printRefusals(failure.refusals);
    console.log(
      failure.error === undefined
        ? "Nothing was made, because the language model's suggestions were still refused after its last try."
        : `✖ The language model failed while suggesting phrases. ${messageOf(failure.error)}\nNothing was made.`,
    );
    console.log("Run the command again, or give phrases of your own.");
  } else if (failure.kind === "remake") {
    console.log(
      failure.reason === "started"
        ? `✖ ${failure.date} has started somewhere, so players may be on its puzzle. Only a puzzle whose date hasn't started can be re-made.`
        : `✖ ${failure.date} has no puzzle in piicasso's schedule to re-make.`,
    );
    console.log("Nothing was made.");
  } else if (remake) {
    console.log(
      `\n✖ ${failure.date}: "${failure.phrase}" wasn't re-made. ${messageOf(failure.error)}`,
    );
    console.log(
      failure.undeleted.length > 0
        ? `  Its file is as it was, but these new paintings couldn't be deleted: ${failure.undeleted.join(", ")}`
        : "  Its file is as it was, and none of its new paintings is left in storage.",
    );
  } else {
    console.log(
      `\n✖ ${failure.date}: "${failure.phrase}" failed. ${messageOf(failure.error)}`,
    );
    console.log(
      failure.undeleted.length > 0
        ? `  It has no file, but these paintings couldn't be deleted: ${failure.undeleted.join(", ")}`
        : "  It has no file, and none of its paintings is left in storage.",
    );
    console.log(`  Running the command again carries on from ${failure.date}.`);
  }
}

/**
 * @param {Puzzle[]} puzzles
 * @param {string} reviewPagePath
 */
function printPuzzlesMade(puzzles, reviewPagePath) {
  console.log(
    `\nMade ${puzzles.length} ${puzzles.length === 1 ? "puzzle" : "puzzles"}:`,
  );
  for (const { date, phrase } of puzzles) console.log(`  ${date}: "${phrase}"`);
  console.log(
    `Review them on their page: ${pathToFileURL(reviewPagePath).href}`,
  );
  console.log(
    "Next, run pnpm content:check, then open a pull request with the new files.",
  );
}

async function main() {
  const read = readArguments(process.argv.slice(2));
  if ("help" in read) {
    console.log(USAGE);
    return;
  }
  if ("problem" in read) {
    console.log(`✖ ${read.problem}\n\n${USAGE}`);
    process.exitCode = 1;
    return;
  }
  const { request } = read;

  const phrases =
    request.file === undefined
      ? request.phrases
      : await readPhrasesFile(request.file);
  if (request.count === undefined && !request.remake && phrases.length === 0) {
    console.log(USAGE);
    process.exitCode = 1;
    return;
  }

  const keys = readKeys();
  const missing = Object.entries(keys)
    .filter(([, value]) => !value)
    .map(([name]) => name);
  if (missing.length > 0) {
    for (const name of missing) {
      console.log(`✖ ${name} isn't set in apps/web/.env`);
    }
    console.log("Nothing was made.");
    process.exitCode = 1;
    return;
  }

  const { puzzles, failure } = await generatePuzzles({
    files: await readScheduleFilesFromDisk(PIICASSO),
    moment: new Date(),
    random: (array) => crypto.getRandomValues(array),
    phrases,
    count: request.count,
    remake: request.remake,
    services: {
      languageModel: createLanguageModel({
        apiKey: keys.OPENAI_API_KEY,
        model: request.languageModel,
      }),
      painter: createPainter({
        apiKey: keys.OPENAI_API_KEY,
        model: request.imageModel,
        quality: request.imageQuality,
      }),
      storage: createStorage({ token: keys.BLOB_READ_WRITE_TOKEN }),
      schedule: { write: (entry) => writeEntryToDisk(PIICASSO, entry) },
    },
    report: printProgress,
  });

  if (failure) {
    printFailure(failure, request.remake);
    process.exitCode = 1;
  }
  if (puzzles.length > 0) {
    printPuzzlesMade(
      puzzles,
      await writeReviewPage(puzzles, { moment: new Date() }),
    );
  }
}

main().catch((error) => {
  console.error("The puzzle generator failed:", error);
  process.exitCode = 1;
});
