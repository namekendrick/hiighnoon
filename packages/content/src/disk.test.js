import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LAUNCH_DATE } from "@workspace/config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  readScheduleFilesFromDisk,
  readSchedulesFromDisk,
  writeEntryToDisk,
} from "./disk.js";
import { CONTENT_TYPES, readSchedule } from "./index.js";

const SCHEDULES_FOLDER = fileURLToPath(
  new URL("../schedules/", import.meta.url),
);

const piicasso = CONTENT_TYPES.find((type) => type.slug === "piicasso");

const BLOB = "https://ab12cd34ef56gh78.public.blob.vercel-storage.com";

const PUZZLE = {
  phrase: "Time flies",
  paintings: [
    {
      imageUrl: `${BLOB}/piicasso/q7xk2b9w.webp`,
      artist: "Salvador Dalí",
      style: "Surrealism",
    },
    {
      imageUrl: `${BLOB}/piicasso/m3vz8r1p.webp`,
      artist: "Katsushika Hokusai",
      style: "Ukiyo-e",
    },
    {
      imageUrl: `${BLOB}/piicasso/h5nd4c6y.webp`,
      artist: "Claude Monet",
      style: "Impressionism",
    },
  ],
};

describe("the schedules on disk", () => {
  it("pass for every game", async () => {
    const { problems } = await readSchedulesFromDisk();

    expect(problems).toEqual([]);
  });

  // piicasso went live after the hub, so its schedule starts later.
  it("start iicebreaker's schedule on the launch date", async () => {
    const { schedules } = await readSchedulesFromDisk();
    const schedule = schedules.find(
      ({ contentType }) => contentType.slug === "iicebreaker",
    );

    expect(schedule?.entries[0]?.date).toBe(LAUNCH_DATE);
  });
});

describe("writing an entry", () => {
  let folder = "";

  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "schedules-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  /**
   * One game's entries, read back from the test's folder, and every game's
   * problems.
   *
   * @param {import("./content-types.js").ContentType} contentType
   */
  async function readBack(contentType) {
    const { schedules, problems } = await readSchedulesFromDisk({ folder });
    const schedule = schedules.find(
      (candidate) => candidate.contentType === contentType,
    );
    return { entries: schedule?.entries, problems };
  }

  /**
   * @param {string} schedulesFolder
   * @param {string[]} names Paths from the schedules folder.
   * @returns {Promise<{ name: string, contents: string }[]>}
   */
  function readFiles(schedulesFolder, names) {
    return Promise.all(
      names.map(async (name) => ({
        name,
        contents: await readFile(path.join(schedulesFolder, name), "utf8"),
      })),
    );
  }

  it("writes every schedule file on disk again, byte for byte", async () => {
    const { schedules } = await readSchedulesFromDisk();
    /** @type {string[]} */
    const names = [];
    for (const { contentType, entries } of schedules) {
      for (const entry of entries) {
        await writeEntryToDisk(contentType, entry, { folder });
        names.push(`${contentType.slug}/${entry.date}.json`);
      }
    }

    expect(await readFiles(folder, names)).toEqual(
      await readFiles(SCHEDULES_FOLDER, names),
    );
  });

  it("reads an entry written for a new date back with the same fields", async () => {
    await writeEntryToDisk(
      piicasso,
      { date: "2027-02-01", fields: PUZZLE },
      { folder },
    );

    expect(await readBack(piicasso)).toEqual({
      entries: [{ date: "2027-02-01", fields: PUZZLE }],
      problems: [],
    });
  });

  it("replaces the file of a date that already has one", async () => {
    const remade = {
      ...PUZZLE,
      paintings: [
        PUZZLE.paintings[0],
        {
          imageUrl: `${BLOB}/piicasso/w2gj6t0s.webp`,
          artist: "Henri Matisse",
          style: "Fauvism",
        },
        PUZZLE.paintings[2],
      ],
    };
    await writeEntryToDisk(
      piicasso,
      { date: "2027-02-01", fields: PUZZLE },
      { folder },
    );

    await writeEntryToDisk(
      piicasso,
      { date: "2027-02-01", fields: remade },
      { folder },
    );

    expect(await readBack(piicasso)).toEqual({
      entries: [{ date: "2027-02-01", fields: remade }],
      problems: [],
    });
  });

  it("writes the fields in the content type's order, whatever their order in the entry", async () => {
    const fields = {
      paintings: PUZZLE.paintings.map(({ imageUrl, artist, style }) => ({
        style,
        artist,
        imageUrl,
      })),
      phrase: PUZZLE.phrase,
    };

    await writeEntryToDisk(
      piicasso,
      { date: "2027-02-01", fields },
      { folder },
    );

    expect(
      await readFile(path.join(folder, "piicasso/2027-02-01.json"), "utf8"),
    ).toBe(`{
  "phrase": "Time flies",
  "paintings": [
    {
      "imageUrl": "${BLOB}/piicasso/q7xk2b9w.webp",
      "artist": "Salvador Dalí",
      "style": "Surrealism"
    },
    {
      "imageUrl": "${BLOB}/piicasso/m3vz8r1p.webp",
      "artist": "Katsushika Hokusai",
      "style": "Ukiyo-e"
    },
    {
      "imageUrl": "${BLOB}/piicasso/h5nd4c6y.webp",
      "artist": "Claude Monet",
      "style": "Impressionism"
    }
  ]
}
`);
  });

  describe("with an entry that breaks its content type's rules", () => {
    const broken = {
      date: "2027-02-01",
      fields: {
        phrase: "Time  flies",
        paintings: [
          PUZZLE.paintings[0],
          PUZZLE.paintings[1],
          {
            imageUrl: `${BLOB}/piicasso/h5nd4c6y.webp`,
            style: "Impressionism",
          },
        ],
      },
    };

    it("refuses it, naming the problems", async () => {
      expect(await writeEntryToDisk(piicasso, broken, { folder })).toEqual({
        problems: [
          {
            path: "piicasso/2027-02-01.json",
            message: "phrase: The phrase has two spaces in a row",
          },
          {
            path: "piicasso/2027-02-01.json",
            message: "painting 3: Missing the artist field",
          },
        ],
      });
    });

    it("writes no file", async () => {
      await writeEntryToDisk(piicasso, broken, { folder });

      expect(await readBack(piicasso)).toEqual({ entries: [], problems: [] });
    });

    it("leaves the file its date already has as it was", async () => {
      await writeEntryToDisk(
        piicasso,
        { date: "2027-02-01", fields: PUZZLE },
        { folder },
      );

      await writeEntryToDisk(piicasso, broken, { folder });

      expect(await readBack(piicasso)).toEqual({
        entries: [{ date: "2027-02-01", fields: PUZZLE }],
        problems: [],
      });
    });
  });
});

describe("reading a game's schedule files", () => {
  let folder = "";

  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "schedules-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it("names each file from the game's folder, as readSchedule takes them", async () => {
    const iicebreaker = CONTENT_TYPES.find(
      (type) => type.slug === "iicebreaker",
    );
    await writeEntryToDisk(
      piicasso,
      { date: "2027-02-01", fields: PUZZLE },
      { folder },
    );
    await writeEntryToDisk(
      iicebreaker,
      { date: "2027-02-01", fields: { text: "What's your favorite quote?" } },
      { folder },
    );

    const files = await readScheduleFilesFromDisk(piicasso, { folder });

    expect(readSchedule(piicasso, files, { launchDate: LAUNCH_DATE })).toEqual({
      entries: [{ date: "2027-02-01", fields: PUZZLE }],
      problems: [],
    });
  });

  it("gives none for a game without a folder", async () => {
    expect(await readScheduleFilesFromDisk(piicasso, { folder })).toEqual([]);
  });
});
