import { LAUNCH_DATE } from "@workspace/config";
import { CONTENT_TYPES, readSchedule } from "@workspace/content";
import { describe, expect, it } from "vitest";

import { generatePuzzles } from "./generate.js";

const piicasso = CONTENT_TYPES.find((type) => type.slug === "piicasso");

const STORE = "https://ab12cd34ef56gh78.public.blob.vercel-storage.com";

const MOMENT = new Date("2027-01-20T12:00:00.000Z");

/**
 * @param {string} date
 * @param {string} phrase
 */
function puzzleFile(date, phrase) {
  const paintings = [
    ["q7xk2b9w", "Salvador Dalí", "Surrealism"],
    ["m3vz8r1p", "Katsushika Hokusai", "Ukiyo-e"],
    ["h5nd4c6y", "Claude Monet", "Impressionism"],
  ].map(([name, artist, style]) => ({
    imageUrl: `${STORE}/piicasso/${name}.webp`,
    artist,
    style,
  }));
  return {
    name: `${date}.json`,
    contents: JSON.stringify({ phrase, paintings }, null, 2),
  };
}

const SCHEDULE = [
  puzzleFile("2027-01-29", "Spill the beans"),
  puzzleFile("2027-01-30", "Don't look back"),
  puzzleFile("2027-01-31", "Bite the bullet"),
];

/**
 * A random source, like `crypto.getRandomValues`, that draws the same values
 * on every run for the same seed.
 *
 * @param {number} seed
 * @returns {(array: Uint32Array) => Uint32Array}
 */
function seededRandom(seed) {
  let state = seed;
  return (array) => {
    for (let index = 0; index < array.length; index += 1) {
      // Mulberry32.
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), state | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      array[index] = (value ^ (value >>> 14)) >>> 0;
    }
    return array;
  };
}

/** The writing that the fake painter paints into a painting, as a line of it. */
const WRITING = "A signature in the corner";

/**
 * The four services, faked. The language model writes each painting's image
 * prompt from the phrase and the painting's take and artist, and finds the
 * painter's writing in a painting. The painter paints an image prompt as the
 * image's bytes, storage keeps each image at its URL, and the schedule keeps
 * each file written.
 *
 * @param {object} [failures] Where the fakes fail, as the real services can.
 * @param {(phrase: string) => boolean} [failures.imagePrompts]
 * @param {(imagePrompt: string) => boolean} [failures.painting]
 * @param {(imagePrompt: string, time: number) => boolean} [failures.paintsWriting]
 *   Whether the painter paints writing into the painting it makes from
 *   `imagePrompt` for the `time`th time, counting from 1.
 * @param {number} [failures.upload] The upload that fails, counting from 1
 *   across the run.
 * @param {boolean} [failures.deleting] Whether every deletion fails.
 * @param {boolean} [failures.writing] Whether the schedule refuses every file.
 */
function fakeServices(failures = {}) {
  const log = {
    /** Every call to the language model, the painter or storage. */
    requests: 0,
    /** @type {{ phrase: string, paintings: { artist: string, style: string, take: string }[], imagePrompts: string[] }[]} */
    imagePrompts: [],
    /** The image prompt of each painting made, in order. @type {string[]} */
    paintings: [],
    /** How many paintings the language model has found no writing in. */
    passedChecks: 0,
    /** @type {{ path: string, url: string, image: { data: Uint8Array, format: string } }[]} */
    uploads: [],
    /** @type {string[]} */
    deletions: [],
    /** @type {{ name: string, contents: string }[]} */
    files: [],
  };
  let uploadsTried = 0;

  const services = {
    languageModel: {
      /** @param {{ phrase: string, paintings: { artist: string, style: string, take: string }[] }} request */
      async writeImagePrompts({ phrase, paintings }) {
        log.requests += 1;
        if (failures.imagePrompts?.(phrase)) {
          throw new Error("The language model is down");
        }
        const imagePrompts = paintings.map(
          ({ artist, take }) =>
            `"${phrase}", taken ${take}, as ${artist} would paint it`,
        );
        log.imagePrompts.push({ phrase, paintings, imagePrompts });
        return imagePrompts;
      },
      /** @param {{ data: Uint8Array, format: string }} image */
      async findWriting(image) {
        log.requests += 1;
        const painted = new TextDecoder().decode(image.data);
        if (painted.endsWith(`\n${WRITING}`)) return [WRITING];
        log.passedChecks += 1;
        return [];
      },
    },
    painter: {
      /** @param {string} imagePrompt */
      async paint(imagePrompt) {
        log.requests += 1;
        if (failures.painting?.(imagePrompt)) {
          throw new Error("The painter is down");
        }
        log.paintings.push(imagePrompt);
        const time = log.paintings.filter(
          (made) => made === imagePrompt,
        ).length;
        const painted = failures.paintsWriting?.(imagePrompt, time)
          ? `${imagePrompt}\n${WRITING}`
          : imagePrompt;
        return { data: new TextEncoder().encode(painted), format: "webp" };
      },
    },
    storage: {
      /**
       * @param {string} path
       * @param {{ data: Uint8Array, format: string }} image
       */
      async upload(path, image) {
        log.requests += 1;
        uploadsTried += 1;
        if (uploadsTried === failures.upload) {
          throw new Error("Storage is down");
        }
        const url = `${STORE}/${path}`;
        log.uploads.push({ path, url, image });
        return { url };
      },
      /** @param {string} url */
      async delete(url) {
        log.requests += 1;
        if (failures.deleting) throw new Error("Storage is down");
        log.deletions.push(url);
      },
    },
    schedule: {
      /** @param {{ date: string, fields: Record<string, unknown> }} entry */
      async write({ date, fields }) {
        if (failures.writing) {
          return {
            problems: [
              { path: `piicasso/${date}.json`, message: "The disk is full" },
            ],
          };
        }
        log.files.push({
          name: `${date}.json`,
          contents: `${JSON.stringify(fields, null, 2)}\n`,
        });
        return { problems: [] };
      },
    },
  };
  return { services, log };
}

/**
 * {@link fakeServices}, with a language model that suggests each list of
 * `suggestions` in turn, one list for each request, and then fails.
 *
 * @param {string[][]} suggestions
 */
function fakeServicesSuggesting(suggestions) {
  const { services, log } = fakeServices();
  /** @type {{ count: number, scheduled: string[], suggested: string[] }[]} */
  const suggestionRequests = [];
  const languageModel = {
    ...services.languageModel,
    /** @param {{ count: number, scheduled: string[], suggested: string[] }} request */
    async suggestPhrases(request) {
      log.requests += 1;
      suggestionRequests.push(request);
      const suggested = suggestions[suggestionRequests.length - 1];
      if (!suggested) throw new Error("The language model is down");
      return suggested;
    },
  };
  return {
    services: { ...services, languageModel },
    log,
    suggestionRequests,
  };
}

/**
 * @param {ReturnType<typeof fakeServices>["log"]} log
 * @returns {{ phrase: string, paintings: { imageUrl: string, artist: string, style: string }[] }[]}
 */
function puzzlesWritten(log) {
  return log.files.map(({ contents }) => JSON.parse(contents));
}

/**
 * @param {ReturnType<typeof fakeServices>["log"]} log
 * @param {string} imageUrl
 * @returns {string} The image prompt that the image stored at `imageUrl` was
 *   painted from, which the fake painter keeps as the image's bytes.
 */
function paintedFrom(log, imageUrl) {
  const upload = log.uploads.find(({ url }) => url === imageUrl);
  return new TextDecoder().decode(upload?.image.data);
}

/**
 * A run of the generator on {@link SCHEDULE} at {@link MOMENT}, unless the
 * test says otherwise.
 *
 * @param {Partial<Parameters<typeof generatePuzzles>[0]> & Pick<Parameters<typeof generatePuzzles>[0], "services" | "phrases">} run
 */
function generate(run) {
  return generatePuzzles({
    files: SCHEDULE,
    moment: MOMENT,
    random: seededRandom(1),
    ...run,
  });
}

describe("dates", () => {
  it.each([
    ["2027-03-01T23:59:59.999+14:00", "2027-03-02"],
    ["2027-03-02T00:00:00.000+14:00", "2027-03-03"],
  ])(
    "start an empty schedule on the first date that hasn't started anywhere, at %s",
    async (moment, date) => {
      const { services, log } = fakeServices();

      await generate({
        files: [],
        moment: new Date(moment),
        services,
        phrases: ["Time flies"],
      });

      expect(log.files.map(({ name }) => name)).toEqual([`${date}.json`]);
    },
  );

  it("follow the schedule's last date, one per puzzle", async () => {
    const { services, log } = fakeServices();

    await generate({ services, phrases: ["Time flies", "Break the ice"] });

    expect(log.files.map(({ name }) => name)).toEqual([
      "2027-02-01.json",
      "2027-02-02.json",
    ]);
  });
});

describe("phrases", () => {
  it("make the author's puzzles in the order given", async () => {
    const { services, log } = fakeServices();

    await generate({
      services,
      phrases: ["Time flies", "Break the ice", "Hit the sack"],
    });

    expect(
      log.files.map(({ name, contents }) => [
        name,
        JSON.parse(contents).phrase,
      ]),
    ).toEqual([
      ["2027-02-01.json", "Time flies"],
      ["2027-02-02.json", "Break the ice"],
      ["2027-02-03.json", "Hit the sack"],
    ]);
  });

  it("refuse one that breaks a rule, with the content check's reason, before any request", async () => {
    const { services, log } = fakeServices();

    const run = await generate({
      services,
      phrases: ["Time flies", "Break  the ice"],
    });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "phrases",
        refusals: [
          {
            phrase: "Break  the ice",
            reasons: ["The phrase has two spaces in a row"],
          },
        ],
      },
    });
    expect(log.requests).toBe(0);
    expect(log.files).toEqual([]);
  });

  it("refuse one already in the schedule, ignoring case and punctuation, before any request", async () => {
    const { services, log } = fakeServices();

    const run = await generate({
      services,
      phrases: ["Time flies", "dont look back!"],
    });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "phrases",
        refusals: [
          {
            phrase: "dont look back!",
            reasons: [expect.stringContaining("2027-01-30")],
          },
        ],
      },
    });
    expect(log.requests).toBe(0);
    expect(log.files).toEqual([]);
  });

  it("refuse one given twice, ignoring case and punctuation, before any request", async () => {
    const { services, log } = fakeServices();

    const run = await generate({
      services,
      phrases: ["Time flies", "Break the ice", "time, flies."],
    });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "phrases",
        refusals: [
          {
            phrase: "time, flies.",
            reasons: [expect.stringContaining("twice")],
          },
        ],
      },
    });
    expect(log.requests).toBe(0);
    expect(log.files).toEqual([]);
  });
});

describe("a count", () => {
  it("makes a puzzle of each of the language model's suggestions, in order", async () => {
    const { services, log } = fakeServicesSuggesting([
      ["Time flies", "Break the ice", "Hit the sack"],
    ]);

    await generate({ services, count: 3 });

    expect(
      log.files.map(({ name, contents }) => [
        name,
        JSON.parse(contents).phrase,
      ]),
    ).toEqual([
      ["2027-02-01.json", "Time flies"],
      ["2027-02-02.json", "Break the ice"],
      ["2027-02-03.json", "Hit the sack"],
    ]);
  });

  it.each([
    ["an unplayable suggestion", "Break  the ice"],
    [
      "a suggestion already in the schedule, ignoring case and punctuation,",
      "spill the beans!",
    ],
    [
      "a suggestion repeated in the run, ignoring case and punctuation,",
      "time, flies.",
    ],
  ])("replaces %s by asking the language model again", async (_, refused) => {
    const { services, log } = fakeServicesSuggesting([
      ["Time flies", refused, "Hit the sack"],
      ["Cut corners"],
    ]);

    await generate({ services, count: 3 });

    expect(puzzlesWritten(log).map(({ phrase }) => phrase)).toEqual([
      "Time flies",
      "Hit the sack",
      "Cut corners",
    ]);
  });

  it("gives the language model the schedule's phrases, and its earlier suggestions when asking again", async () => {
    const { services, suggestionRequests } = fakeServicesSuggesting([
      ["Time flies", "Spill the beans"],
      ["Hit the sack"],
    ]);

    await generate({ services, count: 2 });

    const scheduled = ["Spill the beans", "Don't look back", "Bite the bullet"];
    expect(suggestionRequests).toEqual([
      { count: 2, scheduled, suggested: [] },
      { count: 1, scheduled, suggested: ["Time flies", "Spill the beans"] },
    ]);
  });

  it("stops the run before any painting is made when suggestions are still refused after the last try", async () => {
    const { services, log, suggestionRequests } = fakeServicesSuggesting([
      ["Time flies", "Spill the beans"],
      ["Break  the ice"],
      ["time, flies."],
    ]);

    const run = await generate({ services, count: 2 });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "suggestions",
        refusals: [
          {
            phrase: "Spill the beans",
            reasons: [expect.stringContaining("2027-01-29")],
          },
          {
            phrase: "Break  the ice",
            reasons: ["The phrase has two spaces in a row"],
          },
          {
            phrase: "time, flies.",
            reasons: [expect.stringContaining("twice")],
          },
        ],
      },
    });
    expect(suggestionRequests).toHaveLength(3);
    expect(log.requests).toBe(3);
    expect(log.files).toEqual([]);
  });

  it("stops the run before any painting is made when the language model fails", async () => {
    const { services, log } = fakeServicesSuggesting([
      ["Time flies", "Spill the beans"],
    ]);

    const run = await generate({ services, count: 2 });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "suggestions",
        refusals: [
          {
            phrase: "Spill the beans",
            reasons: [expect.stringContaining("2027-01-29")],
          },
        ],
        error: new Error("The language model is down"),
      },
    });
    expect(log.requests).toBe(2);
    expect(log.files).toEqual([]);
  });
});

describe("a schedule with problems", () => {
  it("stops the run before any request, with the content check's problems", async () => {
    const { services, log } = fakeServices();

    const run = await generate({
      files: [...SCHEDULE, puzzleFile("2027-02-02", "Hit the sack")],
      services,
      phrases: ["Time flies"],
    });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "schedule",
        problems: [{ path: "piicasso", message: "2027-02-01 is missing" }],
      },
    });
    expect(log.requests).toBe(0);
    expect(log.files).toEqual([]);
  });
});

describe("paintings", () => {
  const PHRASES = [
    "Time flies",
    "Break the ice",
    "Hit the sack",
    "Cut corners",
    "Spill the tea",
  ];

  it("are in three different artists' styles, taking the phrase each way once", async () => {
    const { services } = fakeServices();

    const { puzzles } = await generate({ services, phrases: PHRASES });

    expect(puzzles).toHaveLength(PHRASES.length);
    for (const { paintings } of puzzles) {
      const pairs = paintings.map(({ artist, style }) => `${artist}, ${style}`);
      expect(new Set(pairs).size).toBe(3);
      expect(paintings.map(({ take }) => take).toSorted()).toEqual([
        "literal",
        "loose",
        "metaphor",
      ]);
    }
  });

  it("are each painted from the image prompt the language model wrote for it", async () => {
    const { services, log } = fakeServices();

    await generate({ services, phrases: PHRASES });

    expect(log.files).toHaveLength(PHRASES.length);
    for (const { phrase, paintings } of puzzlesWritten(log)) {
      const reply = log.imagePrompts.find((reply) => reply.phrase === phrase);
      for (const { imageUrl, artist } of paintings) {
        const index = reply?.paintings.findIndex(
          (painting) => painting.artist === artist,
        );
        expect(paintedFrom(log, imageUrl)).toContain(
          reply?.imagePrompts[index ?? -1],
        );
      }
    }
  });

  it("come back with the take and the image prompt each was painted from", async () => {
    const { services, log } = fakeServices();

    const { puzzles } = await generate({ services, phrases: PHRASES });

    expect(puzzles).toHaveLength(PHRASES.length);
    for (const { phrase, paintings } of puzzles) {
      for (const { imageUrl, artist, take, imagePrompt } of paintings) {
        expect(imagePrompt).toBe(paintedFrom(log, imageUrl));
        expect(imagePrompt).toContain(
          `"${phrase}", taken ${take}, as ${artist} would paint it`,
        );
      }
    }
  });

  it("are each asked for in the artist's style, square, with no writing of any kind", async () => {
    const { services, log } = fakeServices();

    await generate({ services, phrases: ["Time flies"] });

    const [{ paintings }] = puzzlesWritten(log);
    for (const { imageUrl, artist, style } of paintings) {
      const imagePrompt = paintedFrom(log, imageUrl);
      expect(imagePrompt).toContain(artist);
      expect(imagePrompt).toContain(style);
      expect(imagePrompt).toMatch(/\bsquare\b/i);
      expect(imagePrompt).toContain(
        "no writing of any kind: no letters, words, numbers, signs, captions or signature",
      );
    }
  });
});

describe("the writing check", () => {
  it("makes a painting with writing again, from the same image prompt", async () => {
    const { services, log } = fakeServices({
      paintsWriting: (imagePrompt, time) =>
        imagePrompt.includes("taken metaphor") && time === 1,
    });

    const { puzzles } = await generate({ services, phrases: ["Time flies"] });

    expect(puzzles).toHaveLength(1);
    const [{ paintings }] = puzzles;
    const metaphor = paintings.find(({ take }) => take === "metaphor");
    expect(
      log.paintings.filter((made) => made === metaphor?.imagePrompt),
    ).toHaveLength(2);
    expect(paintedFrom(log, metaphor?.imageUrl ?? "")).toBe(
      metaphor?.imagePrompt,
    );
  });

  it("fails a puzzle whose painting holds writing on its third try, uploading nothing and writing no file", async () => {
    const { services, log } = fakeServices({
      paintsWriting: (imagePrompt) => imagePrompt.includes("taken metaphor"),
    });

    const run = await generate({ services, phrases: ["Time flies"] });

    expect(run).toMatchObject({
      puzzles: [],
      failure: { kind: "puzzle", date: "2027-02-01", phrase: "Time flies" },
    });
    expect(run.failure).toHaveProperty(
      "error.message",
      expect.stringContaining("writing"),
    );
    expect(
      log.paintings.filter((made) => made.includes("taken metaphor")),
    ).toHaveLength(3);
    expect(log.uploads).toEqual([]);
    expect(log.files).toEqual([]);
  });

  it("uploads no painting before all three have passed", async () => {
    const { services, log } = fakeServices({
      paintsWriting: (imagePrompt, time) =>
        imagePrompt.includes("taken metaphor") && time === 1,
    });
    /** @type {() => void} */
    let finishPaintingAgain = () => {};
    const paintedAgain = new Promise((resolve) => {
      finishPaintingAgain = () => resolve(undefined);
    });
    const { paint } = services.painter;
    services.painter.paint = async (imagePrompt) => {
      if (log.paintings.includes(imagePrompt)) await paintedAgain;
      return paint(imagePrompt);
    };

    const run = generate({ services, phrases: ["Time flies"] });
    // The fakes answer at once, so by the next timer every step that isn't
    // waiting on the painting made again has run.
    await new Promise((resolve) => setTimeout(resolve));

    expect(log.passedChecks).toBe(2);
    expect(log.uploads).toEqual([]);

    finishPaintingAgain();
    await run;

    expect(log.passedChecks).toBe(3);
    expect(log.uploads).toHaveLength(3);
  });

  it("reports each painting as it's checked, and each one made again", async () => {
    const { services } = fakeServices({
      paintsWriting: (imagePrompt, time) =>
        imagePrompt.includes("taken metaphor") && time === 1,
    });
    /** @type {Record<string, unknown>[]} */
    const progress = [];

    const { puzzles } = await generate({
      services,
      phrases: ["Time flies"],
      report: (step) => progress.push(step),
    });

    const [{ date, paintings }] = puzzles;
    const index = paintings.findIndex(({ take }) => take === "metaphor");
    const { imageUrl, artist, style, take } = paintings[index];
    const painting = index + 1;
    expect(progress.filter((step) => step.painting === painting)).toEqual([
      { step: "painted", date, painting, attempt: 1, artist, style, take },
      { step: "checked", date, painting, writing: [WRITING] },
      { step: "painted", date, painting, attempt: 2, artist, style, take },
      { step: "checked", date, painting, writing: [] },
      { step: "stored", date, painting, url: imageUrl },
    ]);
  });
});

describe("storing", () => {
  it("uploads each painting to the piicasso folder", async () => {
    const { services, log } = fakeServices();

    await generate({ services, phrases: ["Time flies", "Break the ice"] });

    const paths = log.uploads.map(({ path }) => path);
    expect(paths).toHaveLength(6);
    for (const path of paths) expect(path).toMatch(/^piicasso\/[^/]+\.webp$/);
  });

  it("draws a painting's name again when it would hold a word of the phrase", async () => {
    // With the same seed, a run draws the same first name whatever its
    // phrase, so a phrase made from that name's letters makes it hold a word.
    const first = fakeServices();
    await generate({
      files: [],
      services: first.services,
      phrases: ["Time flies"],
      random: seededRandom(7),
    });
    const [{ path: firstPath }] = first.log.uploads;
    const name = firstPath.slice("piicasso/".length, -".webp".length);
    const word = name.replace(/[^a-z]/g, "").slice(0, 4);
    const phrase = `${word.charAt(0).toUpperCase()}${word.slice(1)}`;

    const second = fakeServices();
    await generate({
      files: [],
      services: second.services,
      phrases: [phrase],
      random: seededRandom(7),
    });

    expect(word).toHaveLength(4);
    expect(second.log.uploads.map(({ path }) => path)).not.toContain(firstPath);
    expect(
      readSchedule(piicasso, second.log.files, { launchDate: LAUNCH_DATE }),
    ).toMatchObject({ entries: [{ fields: { phrase } }], problems: [] });
  });

  it("fails a puzzle, uploading nothing, when every name drawn would hold a word of the phrase", async () => {
    const { services, log } = fakeServices();

    const run = await generate({ services, phrases: ["Piicasso"] });

    expect(run).toMatchObject({
      puzzles: [],
      failure: { kind: "puzzle", date: "2027-02-01", phrase: "Piicasso" },
    });
    expect(log.uploads).toEqual([]);
    expect(log.files).toEqual([]);
  });

  it.each([
    ["the language model", { imagePrompts: () => true }],
    [
      "one of the paintings",
      {
        /** @param {string} imagePrompt */
        painting: (imagePrompt) => imagePrompt.includes("taken metaphor"),
      },
    ],
  ])("uploads nothing when %s fails", async (_, failures) => {
    const { services, log } = fakeServices(failures);

    const run = await generate({ services, phrases: ["Time flies"] });

    expect(run).toMatchObject({
      puzzles: [],
      failure: { kind: "puzzle", date: "2027-02-01", phrase: "Time flies" },
    });
    expect(log.uploads).toEqual([]);
    expect(log.files).toEqual([]);
  });

  it("deletes a puzzle's uploads, and writes no file, when one of them fails", async () => {
    const { services, log } = fakeServices({ upload: 2 });

    const run = await generate({ services, phrases: ["Time flies"] });

    expect(run).toMatchObject({
      puzzles: [],
      failure: { kind: "puzzle", date: "2027-02-01", phrase: "Time flies" },
    });
    expect(log.uploads).toHaveLength(2);
    expect(log.deletions.toSorted()).toEqual(
      log.uploads.map(({ url }) => url).toSorted(),
    );
    expect(log.files).toEqual([]);
  });

  it("deletes a puzzle's uploads when its file is refused", async () => {
    const { services, log } = fakeServices({ writing: true });

    const run = await generate({ services, phrases: ["Time flies"] });

    expect(run).toMatchObject({
      puzzles: [],
      failure: { kind: "puzzle", date: "2027-02-01", phrase: "Time flies" },
    });
    expect(log.uploads).toHaveLength(3);
    expect(log.deletions.toSorted()).toEqual(
      log.uploads.map(({ url }) => url).toSorted(),
    );
    expect(log.files).toEqual([]);
  });

  it("names a failed puzzle's uploads that it couldn't delete", async () => {
    const { services, log } = fakeServices({ writing: true, deleting: true });

    const run = await generate({ services, phrases: ["Time flies"] });

    expect(run.failure).toMatchObject({
      kind: "puzzle",
      undeleted: log.uploads.map(({ url }) => url),
    });
    expect(log.uploads).toHaveLength(3);
  });
});

describe("a run", () => {
  it("stops at its first failed puzzle, keeping the ones before it", async () => {
    const { services, log } = fakeServices({
      painting: (imagePrompt) => imagePrompt.includes('"Break the ice"'),
    });

    const run = await generate({
      services,
      phrases: ["Time flies", "Break the ice", "Hit the sack"],
    });

    expect(run).toMatchObject({
      puzzles: [{ date: "2027-02-01", phrase: "Time flies" }],
      failure: { kind: "puzzle", date: "2027-02-02", phrase: "Break the ice" },
    });
    expect(log.files.map(({ name }) => name)).toEqual(["2027-02-01.json"]);
    expect(log.deletions).toEqual([]);
    expect(log.imagePrompts.map(({ phrase }) => phrase)).toEqual([
      "Time flies",
      "Break the ice",
    ]);
  });

  it("reports each puzzle's date and phrase, and each painting as it's made, checked and stored", async () => {
    const { services } = fakeServices();
    /** @type {unknown[]} */
    const progress = [];

    const { puzzles } = await generate({
      services,
      phrases: ["Time flies", "Break the ice"],
      report: (step) => progress.push(step),
    });

    expect(puzzles).toHaveLength(2);
    expect(progress).toEqual(
      puzzles.flatMap(({ date, phrase, paintings }) => [
        { step: "puzzle", date, phrase },
        ...paintings.map(({ artist, style, take }, index) => ({
          step: "painted",
          date,
          painting: index + 1,
          attempt: 1,
          artist,
          style,
          take,
        })),
        ...paintings.map((_, index) => ({
          step: "checked",
          date,
          painting: index + 1,
          writing: [],
        })),
        ...paintings.map(({ imageUrl }, index) => ({
          step: "stored",
          date,
          painting: index + 1,
          url: imageUrl,
        })),
      ]),
    );
  });
});

describe("a run's files", () => {
  it("pass the content check beside the schedule's own", async () => {
    const { services, log } = fakeServices();

    await generate({
      services,
      phrases: ["Time flies", "Break the ice", "Hit the sack"],
    });

    const { entries, problems } = readSchedule(
      piicasso,
      [...SCHEDULE, ...log.files],
      { launchDate: LAUNCH_DATE },
    );
    expect(problems).toEqual([]);
    expect(entries).toHaveLength(SCHEDULE.length + 3);
  });
});

describe("re-making", () => {
  const OLD_URLS = SCHEDULE.flatMap(({ contents }) =>
    JSON.parse(contents).paintings.map(
      (/** @type {{ imageUrl: string }} */ { imageUrl }) => imageUrl,
    ),
  );

  /** @type {{ imageUrl: string, artist: string, style: string }[]} */
  const PAINTINGS_ON_2027_01_30 = JSON.parse(
    SCHEDULE.find(({ name }) => name === "2027-01-30.json")?.contents ?? "",
  ).paintings;

  /**
   * A re-make of each kind, of the puzzle on 2027-01-30.
   *
   * @type {[string, import("./remaking.js").Remake][]}
   */
  const REMAKES = [
    ["the whole puzzle", { date: "2027-01-30" }],
    ["one painting", { date: "2027-01-30", painting: 2, take: "metaphor" }],
  ];

  it("gives a puzzle whose date hasn't started three new paintings, keeping its phrase", async () => {
    const { services, log } = fakeServices();

    const run = await generate({ services, remake: { date: "2027-01-30" } });

    expect(run.failure).toBeNull();
    expect(log.files.map(({ name }) => name)).toEqual(["2027-01-30.json"]);
    const [{ phrase, paintings }] = puzzlesWritten(log);
    expect(phrase).toBe("Don't look back");
    expect(log.uploads).toHaveLength(3);
    for (const { imageUrl } of paintings) {
      expect(log.uploads.map(({ url }) => url)).toContain(imageUrl);
      expect(OLD_URLS).not.toContain(imageUrl);
    }
  });

  it("gives a puzzle three artists and styles that it didn't use, whatever the draw", async () => {
    const used = PAINTINGS_ON_2027_01_30.map(
      ({ artist, style }) => `${artist}, ${style}`,
    );
    for (let seed = 1; seed <= 50; seed += 1) {
      const { services, log } = fakeServices();

      await generate({
        services,
        random: seededRandom(seed),
        remake: { date: "2027-01-30" },
      });

      const [{ paintings }] = puzzlesWritten(log);
      for (const { artist, style } of paintings) {
        expect(used).not.toContain(`${artist}, ${style}`);
      }
    }
  });

  it("gives the puzzle the new phrase the author gives", async () => {
    const { services, log } = fakeServices();

    await generate({
      services,
      remake: { date: "2027-01-30", phrase: "Break the ice" },
    });

    expect(log.files.map(({ name }) => name)).toEqual(["2027-01-30.json"]);
    expect(puzzlesWritten(log).map(({ phrase }) => phrase)).toEqual([
      "Break the ice",
    ]);
  });

  it.each([
    ["breaks a rule", "Break  the ice", "The phrase has two spaces in a row"],
    [
      "is another date's, ignoring case and punctuation",
      "bite the bullet!",
      expect.stringContaining("2027-01-31"),
    ],
  ])(
    "refuses a new phrase that %s, before any request",
    async (_, phrase, reason) => {
      const { services, log } = fakeServices();

      const run = await generate({
        services,
        remake: { date: "2027-01-30", phrase },
      });

      expect(run).toEqual({
        puzzles: [],
        failure: { kind: "phrases", refusals: [{ phrase, reasons: [reason] }] },
      });
      expect(log.requests).toBe(0);
      expect(log.files).toEqual([]);
    },
  );

  it("re-makes just one painting, with the take given, leaving the other two as they were", async () => {
    const { services, log } = fakeServices();

    const run = await generate({
      services,
      remake: { date: "2027-01-30", painting: 2, take: "metaphor" },
    });

    const [first, , third] = PAINTINGS_ON_2027_01_30;
    const [{ phrase, paintings }] = puzzlesWritten(log);
    expect(phrase).toBe("Don't look back");
    expect(paintings).toEqual([first, expect.any(Object), third]);
    expect(log.uploads.map(({ url }) => url)).toEqual([paintings[1].imageUrl]);
    expect(paintedFrom(log, paintings[1].imageUrl)).toContain(
      `"Don't look back", taken metaphor, as ${paintings[1].artist} would paint it`,
    );
    expect(run.puzzles).toEqual([
      {
        date: "2027-01-30",
        phrase: "Don't look back",
        paintings: [
          first,
          expect.objectContaining({ take: "metaphor" }),
          third,
        ],
      },
    ]);
  });

  it("re-makes one painting in an artist and style that none of the puzzle's paintings used, its own included, whatever the draw", async () => {
    const used = PAINTINGS_ON_2027_01_30.map(
      ({ artist, style }) => `${artist}, ${style}`,
    );
    for (let seed = 1; seed <= 50; seed += 1) {
      const { services, log } = fakeServices();

      await generate({
        services,
        random: seededRandom(seed),
        remake: { date: "2027-01-30", painting: 2, take: "loose" },
      });

      const [{ paintings }] = puzzlesWritten(log);
      const { artist, style } = paintings[1];
      expect(used).not.toContain(`${artist}, ${style}`);
    }
  });

  it("reports the painting it re-makes by its number in the puzzle", async () => {
    const { services } = fakeServices();
    /** @type {unknown[]} */
    const progress = [];

    const { puzzles } = await generate({
      services,
      remake: { date: "2027-01-30", painting: 2, take: "loose" },
      report: (step) => progress.push(step),
    });

    const date = "2027-01-30";
    const { imageUrl, artist, style } = puzzles[0].paintings[1];
    expect(progress).toEqual([
      { step: "puzzle", date, phrase: "Don't look back" },
      {
        step: "painted",
        date,
        painting: 2,
        attempt: 1,
        artist,
        style,
        take: "loose",
      },
      { step: "checked", date, painting: 2, writing: [] },
      { step: "stored", date, painting: 2, url: imageUrl },
    ]);
  });

  it.each(REMAKES)(
    "makes a painting with writing again, re-making %s",
    async (_, remake) => {
      const { services, log } = fakeServices({
        paintsWriting: (imagePrompt, time) =>
          imagePrompt.includes("taken metaphor") && time === 1,
      });

      const { puzzles } = await generate({ services, remake });

      const metaphor = puzzles[0].paintings.find(
        ({ take }) => take === "metaphor",
      );
      expect(
        log.paintings.filter((made) => made === metaphor?.imagePrompt),
      ).toHaveLength(2);
      expect(paintedFrom(log, metaphor?.imageUrl ?? "")).toBe(
        metaphor?.imagePrompt,
      );
    },
  );

  it("fails, naming the painting by its number, when the one it re-makes holds writing on its third try", async () => {
    const { services, log } = fakeServices({ paintsWriting: () => true });

    const run = await generate({
      services,
      remake: { date: "2027-01-30", painting: 2, take: "loose" },
    });

    expect(run).toMatchObject({
      puzzles: [],
      failure: { kind: "puzzle", date: "2027-01-30" },
    });
    expect(run.failure).toHaveProperty(
      "error.message",
      expect.stringContaining("Painting 2"),
    );
    expect(log.paintings).toHaveLength(3);
    expect(log.uploads).toEqual([]);
    expect(log.files).toEqual([]);
  });

  it.each(REMAKES)(
    "refuses a date that has started anywhere, before any request, re-making %s",
    async (_, remake) => {
      const { services, log } = fakeServices();

      const run = await generate({
        moment: new Date("2027-01-30T00:00:00.000+14:00"),
        services,
        remake,
      });

      expect(run).toEqual({
        puzzles: [],
        failure: { kind: "remake", date: "2027-01-30", reason: "started" },
      });
      expect(log.requests).toBe(0);
      expect(log.files).toEqual([]);
    },
  );

  it("re-makes a date until it starts anywhere", async () => {
    const { services, log } = fakeServices();

    await generate({
      moment: new Date("2027-01-29T23:59:59.999+14:00"),
      services,
      remake: { date: "2027-01-30" },
    });

    expect(log.files.map(({ name }) => name)).toEqual(["2027-01-30.json"]);
  });

  it.each([
    { date: "2027-01-28" },
    { date: "2027-02-01", painting: 1, take: /** @type {const} */ ("loose") },
  ])(
    "refuses $date, a date without a puzzle, before any request",
    async (remake) => {
      const { services, log } = fakeServices();

      const run = await generate({ services, remake });

      expect(run).toEqual({
        puzzles: [],
        failure: { kind: "remake", date: remake.date, reason: "no puzzle" },
      });
      expect(log.requests).toBe(0);
      expect(log.files).toEqual([]);
    },
  );

  it("refuses to re-make anything, before any request, while the schedule has problems", async () => {
    const { services, log } = fakeServices();

    const run = await generate({
      files: [...SCHEDULE, puzzleFile("2027-02-02", "Hit the sack")],
      services,
      remake: { date: "2027-01-30" },
    });

    expect(run).toEqual({
      puzzles: [],
      failure: {
        kind: "schedule",
        problems: [{ path: "piicasso", message: "2027-02-01 is missing" }],
      },
    });
    expect(log.requests).toBe(0);
  });

  it.each(REMAKES)(
    "never deletes the old paintings, re-making %s",
    async (_, remake) => {
      const { services, log } = fakeServices();

      const run = await generate({ services, remake });

      expect(run.failure).toBeNull();
      expect(log.deletions).toEqual([]);
    },
  );

  it.each([
    ["the whole puzzle", "an upload fails", REMAKES[0][1], { upload: 2 }],
    [
      "the whole puzzle",
      "its file is refused",
      REMAKES[0][1],
      { writing: true },
    ],
    ["one painting", "its file is refused", REMAKES[1][1], { writing: true }],
  ])(
    "leaves the file as it was, re-making %s, and deletes only what it uploaded, when %s",
    async (_, __, remake, failures) => {
      const { services, log } = fakeServices(failures);

      const run = await generate({ services, remake });

      expect(run).toMatchObject({
        puzzles: [],
        failure: {
          kind: "puzzle",
          date: "2027-01-30",
          phrase: "Don't look back",
        },
      });
      expect(log.files).toEqual([]);
      expect(log.uploads.length).toBeGreaterThan(0);
      expect(log.deletions.toSorted()).toEqual(
        log.uploads.map(({ url }) => url).toSorted(),
      );
      for (const url of OLD_URLS) expect(log.deletions).not.toContain(url);
    },
  );

  it.each([
    [
      "the whole puzzle with a new phrase",
      { date: "2027-01-30", phrase: "Break the ice" },
    ],
    ...REMAKES,
  ])(
    "rewrites the date's file, which passes the content check beside the schedule's others, re-making %s",
    async (_, remake) => {
      const { services, log } = fakeServices();

      await generate({ services, remake });

      const files = SCHEDULE.map(
        (file) => log.files.find(({ name }) => name === file.name) ?? file,
      );
      const { entries, problems } = readSchedule(piicasso, files, {
        launchDate: LAUNCH_DATE,
      });
      expect(problems).toEqual([]);
      expect(entries.map(({ date }) => date)).toEqual([
        "2027-01-29",
        "2027-01-30",
        "2027-01-31",
      ]);
      expect(entries[1].fields).toEqual(puzzlesWritten(log)[0]);
    },
  );
});
