import "dotenv/config";

import { LAUNCH_DATE } from "@workspace/config";
import { describeDates, planLoad } from "@workspace/content";
import { readSchedulesFromDisk } from "@workspace/content/disk";
import { Prisma, prisma } from "@workspace/database";

import { report, reportProblems } from "./report.js";

// Updates go one row at a time, because Prisma has no update that sets a
// different value on each row, and moving the launch date can update every
// future row at once. Prisma's default of five seconds could cut that short.
const TRANSACTION_TIMEOUT_MS = 60_000;

/**
 * @typedef {{ contentType: import("@workspace/content").ContentType, plan: import("@workspace/content").LoadPlan }} GamePlan
 */

/**
 * The Prisma delegate for a content type's table, which Prisma names for the
 * model with its first letter in lowercase.
 *
 * @param {import("@workspace/database").Prisma.TransactionClient} tx
 * @param {import("@workspace/content").ContentType} contentType
 */
function delegateOf(tx, { slug, table }) {
  if (!Object.hasOwn(Prisma.ModelName, table)) {
    throw new Error(
      `${slug}'s content type names the table ${table}, which the Prisma schema doesn't have`,
    );
  }
  return tx[`${table.charAt(0).toLowerCase()}${table.slice(1)}`];
}

/**
 * Plans and applies every game's load in one transaction, so a failure leaves
 * every table as it was.
 *
 * @param {import("@workspace/content").Schedule[]} schedules
 * @param {Date} moment
 * @returns {Promise<GamePlan[]>}
 */
function load(schedules, moment) {
  return prisma.$transaction(
    async (tx) => {
      /** @type {GamePlan[]} */
      const plans = [];
      for (const { contentType, entries } of schedules) {
        const delegate = delegateOf(tx, contentType);
        const rows = await delegate.findMany({
          where: { date: { gte: LAUNCH_DATE } },
        });
        const plan = planLoad(entries, rows, {
          launchDate: LAUNCH_DATE,
          moment,
        });

        if (plan.create.length > 0) {
          await delegate.createMany({
            data: plan.create.map(({ date, fields }) => ({ date, ...fields })),
          });
        }
        for (const { id, fields } of plan.update) {
          await delegate.update({ where: { id }, data: fields });
        }
        if (plan.remove.length > 0) {
          await delegate.deleteMany({
            where: { id: { in: plan.remove.map(({ id }) => id) } },
          });
        }
        plans.push({ contentType, plan });
      }
      return plans;
    },
    { timeout: TRANSACTION_TIMEOUT_MS },
  );
}

/**
 * @param {string} verb
 * @param {{ date: string }[]} changes
 */
function describeChanges(verb, changes) {
  if (changes.length === 0) return `0 ${verb}`;
  const dates = describeDates(changes.map(({ date }) => date));
  return `${changes.length} ${verb} (${dates})`;
}

/** @param {GamePlan[]} plans */
function reportPlans(plans) {
  let changed = false;
  for (const { contentType, plan } of plans) {
    const { slug } = contentType;
    const changes = [
      describeChanges("created", plan.create),
      describeChanges("updated", plan.update),
      describeChanges("removed", plan.remove),
    ];
    report("ok", "Content load", `${slug}: ${changes.join(", ")}`);
    for (const { date, file } of plan.keep) {
      report(
        "warning",
        "Content load",
        file === "changed"
          ? `${slug}/${date}.json differs from its entry, which stays as it is because ${date} has started`
          : `${slug}/${date}.json is gone, but its entry stays because ${date} has started`,
      );
    }
    changed ||=
      plan.create.length + plan.update.length + plan.remove.length > 0;
  }
  if (changed) {
    console.log("Content loaded.");
  } else {
    // .github/workflows/ci.yml greps a second load's output for this line.
    console.log(
      "Content is already in sync: nothing to create, update or remove.",
    );
  }
}

async function main() {
  const moment = new Date();
  const { schedules, problems } = await readSchedulesFromDisk();
  if (problems.length > 0) {
    reportProblems(problems);
    console.log(
      "Content load failed: the schedules have problems, so nothing was loaded.",
    );
    process.exitCode = 1;
    return;
  }

  reportPlans(await load(schedules, moment));
}

main()
  .catch((err) => {
    console.error("Content load failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
