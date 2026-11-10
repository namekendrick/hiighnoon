import { latestStartedDate } from "./dates.js";

/** @typedef {import("./dates.js").CalendarDate} CalendarDate */

/**
 * A row of a game's table: its id and date, and its entry's fields as columns.
 *
 * @typedef {{ id: string, date: CalendarDate } & Record<string, unknown>} Row
 */

/**
 * @typedef {object} LoadPlan Each list is sorted by date.
 * @property {import("./schedule.js").Entry[]} create Entries without a row, whatever their dates.
 * @property {{ id: string, date: CalendarDate, fields: Record<string, unknown> }[]} update Rows whose entries differ, on dates that haven't started, with the entries' fields.
 * @property {{ id: string, date: CalendarDate }[]} remove Rows without an entry, on dates that haven't started.
 * @property {{ date: CalendarDate, file: "changed" | "gone" }[]} keep Rows on started dates whose entries differ or are gone. They stay as they are.
 */

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isJsonObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Whether two JSON values hold the same values. An object's keys may come in
 * any order, because Postgres's jsonb hands objects back in an order of its own.
 *
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
function sameJson(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => sameJson(item, b[i]));
  }
  if (isJsonObject(a) && isJsonObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && sameJson(a[key], b[key]))
    );
  }
  return a === b;
}

/**
 * @param {import("./schedule.js").Entry} entry
 * @param {Row} row
 * @returns {boolean}
 */
function rowDiffers(entry, row) {
  return Object.entries(entry.fields).some(
    ([column, value]) => !sameJson(row[column], value),
  );
}

/**
 * One game's changes, decided before anything is written, from its schedule's
 * entries and its rows at `moment`. A date has started once it has begun
 * anywhere, and a player can be on it, so its row is never changed or removed.
 * Rows dated before `launchDate` are left alone.
 *
 * @param {import("./schedule.js").Entry[]} entries
 * @param {Row[]} rows
 * @param {{ launchDate: CalendarDate, moment: Date }} options
 * @returns {LoadPlan}
 */
export function planLoad(entries, rows, { launchDate, moment }) {
  const latestStarted = latestStartedDate(moment);
  const entriesByDate = new Map(entries.map((entry) => [entry.date, entry]));
  const rowsByDate = new Map(
    rows.filter((row) => row.date >= launchDate).map((row) => [row.date, row]),
  );
  const dates = [...new Set([...entriesByDate.keys(), ...rowsByDate.keys()])];

  /** @type {LoadPlan} */
  const plan = { create: [], update: [], remove: [], keep: [] };
  for (const date of dates.sort()) {
    const entry = entriesByDate.get(date);
    const row = rowsByDate.get(date);
    const started = date <= latestStarted;
    if (!row) {
      plan.create.push(entry);
    } else if (!entry) {
      if (started) plan.keep.push({ date, file: "gone" });
      else plan.remove.push({ id: row.id, date });
    } else if (rowDiffers(entry, row)) {
      if (started) plan.keep.push({ date, file: "changed" });
      else plan.update.push({ id: row.id, date, fields: entry.fields });
    }
  }
  return plan;
}
