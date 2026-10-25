import { describe, expect, it } from "vitest";

import { planLoad } from "./index.js";

const LAUNCH = "2027-01-04";

const BEFORE_JAN_6 = new Date("2027-01-05T23:59:59.999+14:00");
const JAN_6_BEGINS = new Date("2027-01-06T00:00:00.000+14:00");

const EITHER_SIDE_OF_JAN_6 = [
  ["just before 2027-01-06 begins in UTC+14", BEFORE_JAN_6],
  ["as 2027-01-06 begins in UTC+14", JAN_6_BEGINS],
];

const SCHEDULE = [
  { date: "2027-01-04", fields: { text: "What's your favorite ice cream?" } },
  { date: "2027-01-05", fields: { text: "Do you have any hidden talents?" } },
  { date: "2027-01-06", fields: { text: "What did you eat for breakfast?" } },
];

const NOTHING = { create: [], update: [], remove: [], keep: [] };

/**
 * Rows as the loader reads them: the entry's fields as columns beside the
 * date, under an id.
 *
 * @param {{ date: string, fields: Record<string, unknown> }[]} entries
 */
function rowsOf(entries) {
  return entries.map(({ date, fields }) => ({
    id: `row-${date}`,
    date,
    ...fields,
  }));
}

/**
 * The rows once `plan` is applied to them, as the loader applies it to the
 * game's table.
 *
 * @param {ReturnType<typeof rowsOf>} rows
 * @param {import("./index.js").LoadPlan} plan
 */
function applied(rows, plan) {
  const updates = new Map(plan.update.map(({ id, fields }) => [id, fields]));
  const removed = new Set(plan.remove.map(({ id }) => id));
  return [
    ...rows
      .filter((row) => !removed.has(row.id))
      .map((row) => ({ ...row, ...updates.get(row.id) })),
    ...rowsOf(plan.create),
  ];
}

const ROWS_WITH_JAN_6_CHANGED = rowsOf(SCHEDULE).map((row) =>
  row.date === "2027-01-06"
    ? { ...row, text: "What did you have for breakfast?" }
    : row,
);

const ROW_BEFORE_LAUNCH = {
  id: "row-2027-01-03",
  date: "2027-01-03",
  text: "Who's your hero?",
};

describe("the load plan", () => {
  it.each(EITHER_SIDE_OF_JAN_6)(
    "creates every entry in an empty table, started dates included, %s",
    (_, moment) => {
      expect(planLoad(SCHEDULE, [], { launchDate: LAUNCH, moment })).toEqual({
        create: SCHEDULE,
        update: [],
        remove: [],
        keep: [],
      });
    },
  );

  it.each(EITHER_SIDE_OF_JAN_6)(
    "plans nothing for rows that match their entries, %s",
    (_, moment) => {
      expect(
        planLoad(SCHEDULE, rowsOf(SCHEDULE), { launchDate: LAUNCH, moment }),
      ).toEqual(NOTHING);
    },
  );

  describe("for an entry whose file changed", () => {
    it("updates its row in place while its date hasn't begun anywhere", () => {
      expect(
        planLoad(SCHEDULE, ROWS_WITH_JAN_6_CHANGED, {
          launchDate: LAUNCH,
          moment: BEFORE_JAN_6,
        }),
      ).toEqual({
        ...NOTHING,
        update: [
          {
            id: "row-2027-01-06",
            date: "2027-01-06",
            fields: { text: "What did you eat for breakfast?" },
          },
        ],
      });
    });

    it("keeps its row as it is once its date has begun, and reports it", () => {
      expect(
        planLoad(SCHEDULE, ROWS_WITH_JAN_6_CHANGED, {
          launchDate: LAUNCH,
          moment: JAN_6_BEGINS,
        }),
      ).toEqual({
        ...NOTHING,
        keep: [{ date: "2027-01-06", file: "changed" }],
      });
    });
  });

  describe("for a row whose file is gone", () => {
    const schedule = SCHEDULE.filter((entry) => entry.date !== "2027-01-06");
    const rows = rowsOf(SCHEDULE);

    it("removes it while its date hasn't begun anywhere", () => {
      expect(
        planLoad(schedule, rows, { launchDate: LAUNCH, moment: BEFORE_JAN_6 }),
      ).toEqual({
        ...NOTHING,
        remove: [{ id: "row-2027-01-06", date: "2027-01-06" }],
      });
    });

    it("keeps it as it is once its date has begun, and reports it", () => {
      expect(
        planLoad(schedule, rows, { launchDate: LAUNCH, moment: JAN_6_BEGINS }),
      ).toEqual({
        ...NOTHING,
        keep: [{ date: "2027-01-06", file: "gone" }],
      });
    });
  });

  it.each([
    [
      "just before 2027-01-03 begins in UTC+14",
      new Date("2027-01-02T23:59:59.999+14:00"),
    ],
    [
      "as 2027-01-03 begins in UTC+14",
      new Date("2027-01-03T00:00:00.000+14:00"),
    ],
  ])("leaves rows dated before the launch date alone, %s", (_, moment) => {
    const rows = [ROW_BEFORE_LAUNCH, ...rowsOf(SCHEDULE)];

    expect(planLoad(SCHEDULE, rows, { launchDate: LAUNCH, moment })).toEqual(
      NOTHING,
    );
  });

  it.each(EITHER_SIDE_OF_JAN_6)(
    "plans no more changes once applied to the rows in memory, %s",
    (_, moment) => {
      const schedule = [
        ...SCHEDULE.filter((entry) => entry.date !== "2027-01-04"),
        { date: "2027-01-07", fields: { text: "What's your favorite quote?" } },
      ];
      const rows = [
        ROW_BEFORE_LAUNCH,
        ...ROWS_WITH_JAN_6_CHANGED,
        { id: "row-2027-01-08", date: "2027-01-08", text: "Where's home?" },
      ];
      const options = { launchDate: LAUNCH, moment };

      const plan = planLoad(schedule, rows, options);

      expect(planLoad(schedule, applied(rows, plan), options)).toEqual({
        ...NOTHING,
        keep: plan.keep,
      });
    },
  );
});
