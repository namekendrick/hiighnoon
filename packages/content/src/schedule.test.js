import { describe, expect, it } from "vitest";
import * as z from "zod";

import { CONTENT_TYPES, readSchedule, readSchedules } from "./index.js";

const LAUNCH = "2027-01-04";

const iicebreaker = CONTENT_TYPES.find((type) => type.slug === "iicebreaker");

const riiddle = {
  slug: "riiddle",
  fields: z.strictObject({ riddle: z.string() }),
  table: "RiiddleRiddle",
};

/**
 * @param {string} name
 * @param {unknown} fields
 */
function file(name, fields) {
  return { name, contents: JSON.stringify(fields, null, 2) };
}

/** @param {{ name: string, contents: string }[]} files */
function readIicebreaker(files) {
  return readSchedule(iicebreaker, files, { launchDate: LAUNCH });
}

describe("reading a schedule", () => {
  it("gives a valid schedule's entries sorted by date", () => {
    const schedule = readIicebreaker([
      file("2027-01-06.json", { text: "What did you eat for breakfast?" }),
      file("2027-01-04.json", { text: "What's your favorite ice cream?" }),
      file("2027-01-05.json", { text: "Do you have any hidden talents?" }),
    ]);

    expect(schedule).toEqual({
      entries: [
        {
          date: "2027-01-04",
          fields: { text: "What's your favorite ice cream?" },
        },
        {
          date: "2027-01-05",
          fields: { text: "Do you have any hidden talents?" },
        },
        {
          date: "2027-01-06",
          fields: { text: "What did you eat for breakfast?" },
        },
      ],
      problems: [],
    });
  });

  it.each([
    ["2027-02-30.json", "2027-02-30 isn't a real date"],
    ["2027-13-01.json", "2027-13-01 isn't a real date"],
    ["2027-2-3.json", "Not named YYYY-MM-DD.json"],
    ["2027-01-04.txt", "Not named YYYY-MM-DD.json"],
    ["notes.md", "Not named YYYY-MM-DD.json"],
  ])("refuses a file named %s", (name, message) => {
    const schedule = readIicebreaker([
      file(name, { text: "What's your favorite quote?" }),
    ]);

    expect(schedule).toEqual({
      entries: [],
      problems: [{ path: `iicebreaker/${name}`, message }],
    });
  });

  it("refuses a date before the launch date", () => {
    const schedule = readIicebreaker([
      file("2027-01-03.json", { text: "What was your very first job?" }),
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
    ]);

    expect(schedule).toEqual({
      entries: [],
      problems: [
        {
          path: "iicebreaker/2027-01-03.json",
          message: "2027-01-03 is before the launch date, 2027-01-04",
        },
      ],
    });
  });

  it("refuses a gap between two dates, naming the missing date", () => {
    const schedule = readIicebreaker([
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
      file("2027-01-06.json", { text: "What was your very first job?" }),
    ]);

    expect(schedule).toEqual({
      entries: [],
      problems: [{ path: "iicebreaker", message: "2027-01-05 is missing" }],
    });
  });

  it("names a longer gap by its first and last missing dates", () => {
    const schedule = readIicebreaker([
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
      file("2027-01-08.json", { text: "What was your very first job?" }),
    ]);

    expect(schedule.problems).toEqual([
      {
        path: "iicebreaker",
        message: "2027-01-05 through 2027-01-07 are missing",
      },
    ]);
  });

  it.each([
    [
      "broken JSON",
      '{ "text": "Who\'s your professional inspiration?", }',
      expect.stringMatching(/^Not valid JSON: ./),
    ],
    [
      "a JSON array",
      '["Who\'s your professional inspiration?"]',
      "Not a JSON object",
    ],
  ])("refuses a file holding %s", (_, contents, message) => {
    const schedule = readIicebreaker([{ name: "2027-01-04.json", contents }]);

    expect(schedule).toEqual({
      entries: [],
      problems: [{ path: "iicebreaker/2027-01-04.json", message }],
    });
  });

  it.each([
    ["a missing field", {}, "Missing the text field"],
    [
      "a field its content type doesn't know",
      { text: "Who's your professional inspiration?", author: "Ada" },
      "Unknown field: author",
    ],
  ])("refuses an entry with %s", (_, fields, message) => {
    const schedule = readIicebreaker([file("2027-01-04.json", fields)]);

    expect(schedule).toEqual({
      entries: [],
      problems: [{ path: "iicebreaker/2027-01-04.json", message }],
    });
  });

  describe("with iicebreaker's questions", () => {
    it.each([
      ["a blank question", "", "text: The question is blank"],
      [
        "a question with spaces around it",
        " What's your favorite quote? ",
        "text: The question has spaces around it",
      ],
      [
        "a question over two lines",
        "What's your favorite quote?\nWhere's it from?",
        "text: The question runs over more than one line",
      ],
      [
        "a question of 201 characters",
        `${"a".repeat(200)}?`,
        "text: The question is 201 characters, over the limit of 200",
      ],
    ])("refuses %s", (_, text, message) => {
      const schedule = readIicebreaker([file("2027-01-04.json", { text })]);

      expect(schedule).toEqual({
        entries: [],
        problems: [{ path: "iicebreaker/2027-01-04.json", message }],
      });
    });

    it("accepts a question of 200 characters", () => {
      const text = `${"a".repeat(199)}?`;

      expect(readIicebreaker([file("2027-01-04.json", { text })])).toEqual({
        entries: [{ date: "2027-01-04", fields: { text } }],
        problems: [],
      });
    });
  });

  it("reports every problem together, each naming its file", () => {
    const schedule = readIicebreaker([
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
      { name: "2027-01-05.json", contents: '{ "text": "Unfinished' },
      file("2027-01-06.json", {}),
      file("2027-01-07.json", { text: "What was your very first job?" }),
      file("notes.md", "Ideas for February"),
    ]);

    expect(schedule.problems.map((problem) => problem.path)).toEqual([
      "iicebreaker/2027-01-05.json",
      "iicebreaker/2027-01-06.json",
      "iicebreaker/notes.md",
    ]);
  });

  it("ignores hidden files such as .DS_Store", () => {
    const schedule = readIicebreaker([
      { name: ".DS_Store", contents: "\u0000\u0000\u0000\u0001Bud1" },
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
    ]);

    expect(schedule).toEqual({
      entries: [
        { date: "2027-01-04", fields: { text: "What's your favorite quote?" } },
      ],
      problems: [],
    });
  });

  it.each([
    ["a hidden file in a folder", "drafts/.DS_Store"],
    ["a file in a hidden folder", "drafts/.old/2027-01-05.json"],
  ])("ignores %s, such as %s", (_, name) => {
    const schedule = readIicebreaker([
      file(name, { text: "What was your very first job?" }),
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
    ]);

    expect(schedule).toEqual({
      entries: [
        { date: "2027-01-04", fields: { text: "What's your favorite quote?" } },
      ],
      problems: [],
    });
  });
});

describe("reading every schedule", () => {
  it("gives a content type without a folder an empty schedule", () => {
    const files = [
      file("iicebreaker/2027-01-04.json", {
        text: "What's your favorite quote?",
      }),
    ];

    expect(
      readSchedules(files, {
        contentTypes: [iicebreaker, riiddle],
        launchDate: LAUNCH,
      }),
    ).toEqual({
      schedules: [
        {
          contentType: iicebreaker,
          entries: [
            {
              date: "2027-01-04",
              fields: { text: "What's your favorite quote?" },
            },
          ],
        },
        { contentType: riiddle, entries: [] },
      ],
      problems: [],
    });
  });

  it("refuses a folder no content type claims", () => {
    const files = [
      file("iicebraker/2027-01-04.json", {
        text: "What's your favorite quote?",
      }),
      file("iicebraker/2027-01-05.json", {
        text: "What was your very first job?",
      }),
    ];

    expect(
      readSchedules(files, { contentTypes: [iicebreaker], launchDate: LAUNCH }),
    ).toEqual({
      schedules: [{ contentType: iicebreaker, entries: [] }],
      problems: [
        { path: "iicebraker", message: "No content type claims this folder" },
      ],
    });
  });

  it("refuses a file outside any game's folder", () => {
    const files = [
      file("2027-01-04.json", { text: "What's your favorite quote?" }),
    ];

    expect(
      readSchedules(files, { contentTypes: [iicebreaker], launchDate: LAUNCH }),
    ).toEqual({
      schedules: [{ contentType: iicebreaker, entries: [] }],
      problems: [
        { path: "2027-01-04.json", message: "Not in a game's folder" },
      ],
    });
  });

  it("ignores hidden files in the schedules folder", () => {
    const files = [
      { name: ".DS_Store", contents: "\u0000\u0000\u0000\u0001Bud1" },
      file("iicebreaker/2027-01-04.json", {
        text: "What's your favorite quote?",
      }),
    ];

    expect(
      readSchedules(files, { contentTypes: [iicebreaker], launchDate: LAUNCH }),
    ).toEqual({
      schedules: [
        {
          contentType: iicebreaker,
          entries: [
            {
              date: "2027-01-04",
              fields: { text: "What's your favorite quote?" },
            },
          ],
        },
      ],
      problems: [],
    });
  });

  it("ignores a folder holding only hidden files, such as drafts/.DS_Store", () => {
    const files = [
      { name: "drafts/.DS_Store", contents: "Bud1" },
      file("iicebreaker/2027-01-04.json", {
        text: "What's your favorite quote?",
      }),
    ];

    expect(
      readSchedules(files, { contentTypes: [iicebreaker], launchDate: LAUNCH }),
    ).toEqual({
      schedules: [
        {
          contentType: iicebreaker,
          entries: [
            {
              date: "2027-01-04",
              fields: { text: "What's your favorite quote?" },
            },
          ],
        },
      ],
      problems: [],
    });
  });

  it("leaves out a game's schedule while its files have problems", () => {
    const files = [
      file("iicebreaker/2027-01-04.json", {}),
      file("riiddle/2027-01-04.json", {
        riddle: "What has keys but can't open locks?",
      }),
    ];

    expect(
      readSchedules(files, {
        contentTypes: [iicebreaker, riiddle],
        launchDate: LAUNCH,
      }),
    ).toEqual({
      schedules: [
        {
          contentType: riiddle,
          entries: [
            {
              date: "2027-01-04",
              fields: { riddle: "What has keys but can't open locks?" },
            },
          ],
        },
      ],
      problems: [
        {
          path: "iicebreaker/2027-01-04.json",
          message: "Missing the text field",
        },
      ],
    });
  });
});
