import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LAUNCH_DATE } from "@workspace/config";

import { CONTENT_TYPES } from "./content-types.js";
import { readSchedules } from "./schedule.js";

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
 * @returns {Promise<ReturnType<typeof readSchedules>>}
 */
export async function readSchedulesFromDisk() {
  return readSchedules(await filesIn(SCHEDULES_FOLDER), {
    contentTypes: CONTENT_TYPES,
    launchDate: LAUNCH_DATE,
  });
}
