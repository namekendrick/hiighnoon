import { addDays, isCalendarDate } from "./dates.js";

/** @typedef {import("./dates.js").CalendarDate} CalendarDate */

const FILE_NAME = /^(\d{4}-\d{2}-\d{2})\.json$/;

/**
 * @typedef {object} ScheduleFile
 * @property {string} name Its path from the folder being read, such as `2027-01-04.json` in a game's folder.
 * @property {string} contents
 */

/**
 * @typedef {object} Entry
 * @property {CalendarDate} date
 * @property {Record<string, unknown>} fields As the content type parses them.
 */

/**
 * @typedef {object} Problem
 * @property {string} path What it concerns, from the schedules folder: a file, such as `iicebreaker/2027-01-04.json`, or a game's folder.
 * @property {string} message What's wrong.
 */

/**
 * @param {string} name
 * @returns {boolean} Whether the file, or any folder it's in, is hidden.
 */
function isHidden(name) {
  return name.split("/").some((part) => part.startsWith("."));
}

/**
 * @param {string} name
 * @param {CalendarDate} launchDate
 * @returns {{ date: CalendarDate } | { problem: string }}
 */
function dateOfFile(name, launchDate) {
  const date = FILE_NAME.exec(name)?.[1];
  if (!date) return { problem: "Not named YYYY-MM-DD.json" };
  if (!isCalendarDate(date)) return { problem: `${date} isn't a real date` };
  if (date < launchDate) {
    return { problem: `${date} is before the launch date, ${launchDate}` };
  }
  return { date };
}

/**
 * What's wrong, in words, for an issue at `path` within `value`. An issue
 * inside an item of a list names the item, counting from 1, as in "painting 2:
 * Missing the artist field".
 *
 * @param {import("zod").core.$ZodIssue} issue
 * @param {PropertyKey[]} path What's left of the issue's path below `value`.
 * @param {any} value The entry as read, or an item within it.
 * @param {Record<string, string>} itemNames
 * @returns {string[]}
 */
function describeIssue(issue, path, value, itemNames) {
  const [field, index, ...rest] = path;
  if (typeof index === "number") {
    const list = String(field);
    const item = `${itemNames[list] ?? list} ${index + 1}`;
    return describeIssue(issue, rest, value[list][index], itemNames).map(
      (message) => `${item}: ${message}`,
    );
  }

  if (path.length === 0) {
    return issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => `Unknown field: ${key}`)
      : [issue.message];
  }
  if (!Object.hasOwn(value, field))
    return [`Missing the ${String(field)} field`];
  return [`${path.join(".")}: ${issue.message}`];
}

/**
 * @param {import("./content-types.js").ContentType} contentType
 * @param {string} contents
 * @returns {{ fields: Record<string, unknown> } | { problems: string[] }}
 */
function fieldsOfEntry(contentType, contents) {
  let value;
  try {
    value = JSON.parse(contents);
  } catch (error) {
    return { problems: [`Not valid JSON: ${error.message}`] };
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { problems: ["Not a JSON object"] };
  }

  const parsed = contentType.fields.safeParse(value);
  if (parsed.success) return { fields: parsed.data };
  return {
    problems: parsed.error.issues.flatMap((issue) =>
      describeIssue(issue, issue.path, value, contentType.itemNames ?? {}),
    ),
  };
}

/**
 * @param {CalendarDate[]} dates In order.
 * @returns {string[]} A problem for each run of dates missing between them.
 */
function gapsBetween(dates) {
  return dates.slice(1).flatMap((date, i) => {
    const firstMissing = addDays(dates[i], 1);
    const lastMissing = addDays(date, -1);
    if (firstMissing > lastMissing) return [];
    return firstMissing === lastMissing
      ? [`${firstMissing} is missing`]
      : [`${firstMissing} through ${lastMissing} are missing`];
  });
}

/**
 * One game's schedule, read from the files in its folder: its entries, sorted
 * by date, or every problem found.
 *
 * @param {import("./content-types.js").ContentType} contentType
 * @param {ScheduleFile[]} files
 * @param {{ launchDate: CalendarDate }} options
 * @returns {{ entries: Entry[], problems: Problem[] }}
 */
export function readSchedule(contentType, files, { launchDate }) {
  /** @type {Entry[]} */
  const entries = [];
  /** @type {Problem[]} */
  const problems = [];
  /** @type {CalendarDate[]} */
  const dates = [];

  const byName = [...files].sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const file of byName) {
    if (isHidden(file.name)) continue;
    const path = `${contentType.slug}/${file.name}`;

    const named = dateOfFile(file.name, launchDate);
    if ("problem" in named) {
      problems.push({ path, message: named.problem });
      continue;
    }
    dates.push(named.date);

    const parsed = fieldsOfEntry(contentType, file.contents);
    if ("problems" in parsed) {
      problems.push(...parsed.problems.map((message) => ({ path, message })));
      continue;
    }
    entries.push({ date: named.date, fields: parsed.fields });
  }

  for (const message of gapsBetween(dates)) {
    problems.push({ path: contentType.slug, message });
  }

  if (problems.length > 0) return { entries: [], problems };
  return { entries, problems };
}

/**
 * @typedef {object} Schedule
 * @property {import("./content-types.js").ContentType} contentType
 * @property {Entry[]} entries Sorted by date.
 */

/**
 * Every game's schedule, read from the files in the schedules folder, each
 * named by its path there, such as `iicebreaker/2027-01-04.json`. A game whose
 * files have problems has no schedule until they're fixed.
 *
 * @param {ScheduleFile[]} files
 * @param {{ contentTypes: import("./content-types.js").ContentType[], launchDate: CalendarDate }} options
 * @returns {{ schedules: Schedule[], problems: Problem[] }}
 */
export function readSchedules(files, { contentTypes, launchDate }) {
  /** @type {Map<string, ScheduleFile[]>} */
  const folders = new Map();
  /** @type {string[]} */
  const looseFiles = [];
  for (const file of files) {
    if (isHidden(file.name)) continue;
    const [folder, ...rest] = file.name.split("/");
    if (rest.length === 0) {
      looseFiles.push(file.name);
      continue;
    }
    const folderFiles = folders.get(folder) ?? [];
    folderFiles.push({ name: rest.join("/"), contents: file.contents });
    folders.set(folder, folderFiles);
  }

  /** @type {Schedule[]} */
  const schedules = [];
  /** @type {Problem[]} */
  const problems = [];
  for (const contentType of contentTypes) {
    const schedule = readSchedule(
      contentType,
      folders.get(contentType.slug) ?? [],
      { launchDate },
    );
    if (schedule.problems.length > 0) problems.push(...schedule.problems);
    else schedules.push({ contentType, entries: schedule.entries });
  }

  const slugs = new Set(contentTypes.map((contentType) => contentType.slug));
  for (const folder of [...folders.keys()].sort()) {
    if (!slugs.has(folder)) {
      problems.push({
        path: folder,
        message: "No content type claims this folder",
      });
    }
  }
  for (const name of looseFiles.sort()) {
    problems.push({ path: name, message: "Not in a game's folder" });
  }

  return { schedules, problems };
}
