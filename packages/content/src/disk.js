import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LAUNCH_DATE } from "@workspace/config";

import { CONTENT_TYPES } from "./content-types.js";
import { readSchedule, readSchedules } from "./schedule.js";

const SCHEDULES_FOLDER = fileURLToPath(
  new URL("../schedules/", import.meta.url),
);

/**
 * @param {string} folder
 * @param {string} [prefix] The folder's path from the schedules folder, with a trailing slash.
 * @returns {Promise<import("./schedule.js").ScheduleFile[]>}
 */
async function filesIn(folder, prefix = "") {
  const files = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const name = `${prefix}${entry.name}`;
    const location = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await filesIn(location, `${name}/`)));
    } else {
      files.push({ name, contents: await readFile(location, "utf8") });
    }
  }
  return files;
}

/**
 * Every game's schedule, read from `packages/content/schedules`. The web app
 * reads entries from the database instead, because these files aren't
 * deployed with it.
 *
 * @param {{ folder?: string }} [options] `folder` stands in for the schedules folder.
 * @returns {Promise<ReturnType<typeof readSchedules>>}
 */
export async function readSchedulesFromDisk({
  folder = SCHEDULES_FOLDER,
} = {}) {
  return readSchedules(await filesIn(folder), {
    contentTypes: CONTENT_TYPES,
    launchDate: LAUNCH_DATE,
  });
}

/**
 * One game's schedule files, named from its folder as `readSchedule` takes
 * them, or none while the game has no folder.
 *
 * @param {import("./content-types.js").ContentType} contentType
 * @param {{ folder?: string }} [options] `folder` stands in for the schedules folder.
 * @returns {Promise<import("./schedule.js").ScheduleFile[]>}
 */
export async function readScheduleFilesFromDisk(
  contentType,
  { folder = SCHEDULES_FOLDER } = {},
) {
  const prefix = `${contentType.slug}/`;
  return (await filesIn(folder))
    .filter(({ name }) => name.startsWith(prefix))
    .map(({ name, contents }) => ({
      name: name.slice(prefix.length),
      contents,
    }));
}

/**
 * @param {unknown} fields
 * @returns {string} The fields as an entry's file holds them.
 */
function entryFileContents(fields) {
  return `${JSON.stringify(fields, null, 2)}\n`;
}

/**
 * Writes a game's entry as its date's file, shaped like a hand-written one,
 * replacing any file the date has. An entry the content check would refuse is
 * refused with its problems, and nothing is written.
 *
 * @param {import("./content-types.js").ContentType} contentType
 * @param {import("./schedule.js").Entry} entry
 * @param {{ folder?: string }} [options] `folder` stands in for the schedules folder.
 * @returns {Promise<{ problems: import("./schedule.js").Problem[] }>}
 */
export async function writeEntryToDisk(
  contentType,
  { date, fields },
  { folder = SCHEDULES_FOLDER } = {},
) {
  const name = `${date}.json`;
  const { entries, problems } = readSchedule(
    contentType,
    [{ name, contents: entryFileContents(fields) }],
    { launchDate: LAUNCH_DATE },
  );
  if (problems.length > 0) return { problems };

  const gameFolder = path.join(folder, contentType.slug);
  await mkdir(gameFolder, { recursive: true });
  // As the content type parsed them, which puts the fields in its order.
  await writeFile(
    path.join(gameFolder, name),
    entryFileContents(entries[0].fields),
  );
  return { problems: [] };
}
