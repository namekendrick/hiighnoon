import { RUNWAY_WARNING_DAYS, runwayOf } from "@workspace/content";
import { readSchedulesFromDisk } from "@workspace/content/disk";

import { report, reportProblems } from "./report.js";

/**
 * @typedef {import("@workspace/content").Runway} Runway
 * @typedef {import("./report.js").Level} Level
 */

/** @type {Record<Runway["verdict"], { level: Level, threshold: string | null }>} */
const VERDICTS = {
  ok: { level: "ok", threshold: null },
  warn: { level: "warning", threshold: `warns under ${RUNWAY_WARNING_DAYS}` },
};

/** @param {Runway} runway */
function describeRunway({ days, lastDate, verdict }) {
  if (lastDate === null) return "no runway, because its schedule is empty";
  if (days === 0) {
    return `no runway, because its schedule ended on ${lastDate}`;
  }

  const length = `${days} ${days === 1 ? "day" : "days"} of runway, through ${lastDate}`;
  const { threshold } = VERDICTS[verdict];
  return threshold ? `${length} (${threshold})` : length;
}

async function main() {
  const { schedules, problems } = await readSchedulesFromDisk();
  const now = new Date();

  reportProblems(problems);

  const verdicts = schedules.map(({ contentType, entries }) => {
    const runway = runwayOf(entries, now);
    report(
      VERDICTS[runway.verdict].level,
      "Content runway",
      `${contentType.slug}: ${describeRunway(runway)}`,
    );
    return runway.verdict;
  });

  // Runway only warns, because a schedule that runs out repeats its entries
  // rather than leaving a day empty.
  if (problems.length > 0) {
    console.log("Content check failed.");
    process.exitCode = 1;
  } else {
    console.log(
      verdicts.includes("warn")
        ? "Content check passed, with warnings."
        : "Content check passed.",
    );
  }
}

main().catch((err) => {
  console.error("Content check failed:", err);
  process.exitCode = 1;
});
