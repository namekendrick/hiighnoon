import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { writeReviewPage } from "./review-page.js";

const STORE = "https://ab12cd34ef56gh78.public.blob.vercel-storage.com";

const MOMENT = new Date("2027-01-20T12:00:00.000Z");

/** @type {import("./generate.js").Puzzle[]} */
const PUZZLES = [
  {
    date: "2027-02-01",
    phrase: "Time flies",
    paintings: [
      {
        imageUrl: `${STORE}/piicasso/q7xk2b9w.webp`,
        artist: "Salvador Dalí",
        style: "Surrealism",
        take: "literal",
        imagePrompt: "A pocket watch with feathered wings soars over a desert.",
      },
      {
        imageUrl: `${STORE}/piicasso/m3vz8r1p.webp`,
        artist: "Katsushika Hokusai",
        style: "Ukiyo-e",
        take: "loose",
        imagePrompt:
          "Calendar pages scatter on the wind like a flock of birds.",
      },
      {
        imageUrl: `${STORE}/piicasso/h5nd4c6y.webp`,
        artist: "Claude Monet",
        style: "Impressionism",
        take: "metaphor",
        imagePrompt: "Children play in a garden as the sun sets around them.",
      },
    ],
  },
  {
    date: "2027-02-02",
    phrase: "Break the ice",
    paintings: [
      {
        imageUrl: `${STORE}/piicasso/x2c9v7b1.webp`,
        artist: "Edvard Munch",
        style: "Expressionism",
        take: "metaphor",
        imagePrompt: "Two strangers at a party share a first, shy laugh.",
      },
      {
        imageUrl: `${STORE}/piicasso/k8j3h6g4.webp`,
        artist: "Johannes Vermeer",
        style: "Dutch Golden Age",
        take: "literal",
        imagePrompt: "A woman taps a frozen pond with a small hammer.",
      },
      {
        imageUrl: `${STORE}/piicasso/p5o1i9u2.webp`,
        artist: "Henri Matisse",
        style: "Fauvism",
        take: "loose",
        imagePrompt: "A warm hand melts a cracked block of blue ice.",
      },
    ],
  },
];

describe("the review page", () => {
  let folder = "";

  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "review-pages-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  /**
   * @param {import("./generate.js").Puzzle[]} puzzles
   * @returns {Promise<string>} The page written for a run that made them.
   */
  async function pageFor(puzzles) {
    return readFile(
      await writeReviewPage(puzzles, { moment: MOMENT, folder }),
      "utf8",
    );
  }

  it("shows each puzzle's date and phrase, and each painting from storage with its artist, style, take as --take names it, and image prompt", async () => {
    const page = await pageFor(PUZZLES);

    for (const { date, phrase, paintings } of PUZZLES) {
      expect(page).toContain(date);
      expect(page).toContain(phrase);
      for (const { imageUrl, artist, style, take, imagePrompt } of paintings) {
        expect(page).toContain(`src="${imageUrl}"`);
        expect(page).toContain(artist);
        expect(page).toContain(style);
        expect(page).toContain(`Take: ${take}`);
        expect(page).toContain(imagePrompt);
      }
    }
  });

  it("shows the language model's text as text, never as markup", async () => {
    const [puzzle] = PUZZLES;
    const [first, ...others] = puzzle.paintings;

    const page = await pageFor([
      {
        ...puzzle,
        phrase: "Rock & roll",
        paintings: [
          { ...first, imagePrompt: "A sign reading <script>alert(1)</script>" },
          ...others,
        ],
      },
    ]);

    expect(page).toContain("Rock &amp; roll");
    expect(page).toContain(
      "A sign reading &lt;script&gt;alert(1)&lt;/script&gt;",
    );
    expect(page).not.toContain("<script>");
  });

  it("shows just the artist and style of a painting that a one-painting re-make left alone", async () => {
    const [puzzle] = PUZZLES;
    const [first, remade, third] = puzzle.paintings;
    const leftAlone = [first, third].map(({ imageUrl, artist, style }) => ({
      imageUrl,
      artist,
      style,
    }));

    const page = await pageFor([
      { ...puzzle, paintings: [leftAlone[0], remade, leftAlone[1]] },
    ]);

    for (const { imageUrl, artist, style } of puzzle.paintings) {
      expect(page).toContain(`src="${imageUrl}"`);
      expect(page).toContain(artist);
      expect(page).toContain(style);
    }
    expect(page).toContain(`Take: ${remade.take}`);
    expect(page).toContain(remade.imagePrompt);
    expect(page).not.toMatch(/\b(?:undefined|null)\b/);
  });

  it("is written anew by each run, leaving earlier runs' pages", async () => {
    const [firstPuzzle, secondPuzzle] = PUZZLES;
    const first = await writeReviewPage([firstPuzzle], {
      moment: MOMENT,
      folder,
    });
    const firstPage = await readFile(first, "utf8");

    const second = await writeReviewPage([secondPuzzle], {
      moment: new Date("2027-01-20T12:04:31.000Z"),
      folder,
    });

    expect(await readdir(folder)).toHaveLength(2);
    expect(await readFile(first, "utf8")).toBe(firstPage);
    expect(await readFile(second, "utf8")).toContain(secondPuzzle.phrase);
  });
});
