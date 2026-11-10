import { describe, expect, it } from "vitest";

import { CONTENT_TYPES, readSchedule } from "./index.js";

const LAUNCH = "2027-01-04";

const piicasso = CONTENT_TYPES.find((type) => type.slug === "piicasso");

const BLOB = "https://ab12cd34ef56gh78.public.blob.vercel-storage.com";

const PUZZLE = {
  phrase: "Golden hour",
  paintings: [
    {
      imageUrl: `${BLOB}/piicasso/2027-01-04-1.png`,
      artist: "Claude Monet",
      style: "Impressionism",
    },
    {
      imageUrl: `${BLOB}/piicasso/2027-01-04-2.png`,
      artist: "Edward Hopper",
      style: "American realism",
    },
    {
      imageUrl: `${BLOB}/piicasso/2027-01-04-3.png`,
      artist: "J. M. W. Turner",
      style: "Romanticism",
    },
  ],
};

/** @param {unknown} fields */
function readPuzzle(fields) {
  return readSchedule(
    piicasso,
    [{ name: "2027-01-04.json", contents: JSON.stringify(fields, null, 2) }],
    { launchDate: LAUNCH },
  );
}

/**
 * A schedule refused for the puzzle's file, with these problems.
 *
 * @param {...string} messages
 */
function refused(...messages) {
  return {
    entries: [],
    problems: messages.map((message) => ({
      path: "piicasso/2027-01-04.json",
      message,
    })),
  };
}

describe("reading piicasso's schedule", () => {
  it("gives a valid puzzle's phrase and paintings", () => {
    expect(readPuzzle(PUZZLE)).toEqual({
      entries: [{ date: "2027-01-04", fields: PUZZLE }],
      problems: [],
    });
  });

  describe("with a phrase that can't be played", () => {
    it.each([
      ["a blank phrase", "", "phrase: The phrase is blank"],
      [
        "a phrase with spaces around it",
        " Golden hour ",
        "phrase: The phrase has spaces around it",
      ],
      [
        "a phrase over two lines",
        "Golden\nhour",
        "phrase: The phrase runs over more than one line",
      ],
      [
        "a phrase of 41 characters",
        "The quick brown fox jumps over a lazy dog",
        "phrase: The phrase is 41 characters, over the limit of 40",
      ],
      [
        "a phrase with two spaces in a row",
        "Golden  hour",
        "phrase: The phrase has two spaces in a row",
      ],
      [
        "a phrase with a digit",
        "Catch 22",
        `phrase: The phrase holds "2", but only the letters A to Z, spaces and ' ’ - , . ? ! & are allowed`,
      ],
      [
        "a phrase with an accented letter",
        "Café au lait",
        `phrase: The phrase holds "é", but only the letters A to Z, spaces and ' ’ - , . ? ! & are allowed`,
      ],
      [
        "a phrase with a colon",
        "Warning: wet floor",
        `phrase: The phrase holds ":", but only the letters A to Z, spaces and ' ’ - , . ? ! & are allowed`,
      ],
      [
        "a phrase with a no-break space, naming it by its code point",
        "Golden hour",
        "phrase: The phrase holds U+00A0, but only the letters A to Z, spaces and ' ’ - , . ? ! & are allowed",
      ],
      ["a phrase with no letters", "?!", "phrase: The phrase has no letters"],
      [
        "a phrase with a 13-character word",
        "An extraordinary day",
        `phrase: The word "extraordinary" is 13 characters, over the limit of 12`,
      ],
      [
        "a word of 13 characters with its punctuation",
        "Kaleidoscope!",
        `phrase: The word "Kaleidoscope!" is 13 characters, over the limit of 12`,
      ],
    ])("refuses %s", (_, phrase, message) => {
      expect(readPuzzle({ ...PUZZLE, phrase })).toEqual(refused(message));
    });
  });

  it.each([
    ["a curly apostrophe", "Don’t look back"],
    [
      "every punctuation mark the tiles show",
      "Rock-a-bye, baby! Don't & won’t. Why?",
    ],
    ["40 characters", "Pack my box with five dozen liquor jugs!"],
    ["a 12-character word", "Kaleidoscope"],
  ])("accepts a phrase with %s", (_, phrase) => {
    expect(readPuzzle({ ...PUZZLE, phrase }).problems).toEqual([]);
  });

  it.each([
    ["two paintings", PUZZLE.paintings.slice(0, 2), 2],
    [
      "four paintings",
      [
        ...PUZZLE.paintings,
        {
          imageUrl: `${BLOB}/piicasso/2027-01-04-4.png`,
          artist: "Berthe Morisot",
          style: "Impressionism",
        },
      ],
      4,
    ],
  ])("refuses a puzzle with %s", (_, paintings, count) => {
    expect(readPuzzle({ ...PUZZLE, paintings })).toEqual(
      refused(`paintings: The puzzle has ${count} paintings, not 3`),
    );
  });

  it("refuses paintings that aren't a list without counting them", () => {
    expect(readPuzzle({ ...PUZZLE, paintings: "three" })).toEqual(
      refused("paintings: Invalid input: expected array, received string"),
    );
  });

  describe("with a painting that has a problem", () => {
    /**
     * The puzzle with its second painting changed.
     *
     * @param {(painting: Record<string, unknown>) => Record<string, unknown>} change
     */
    function withSecondPainting(change) {
      const paintings = [...PUZZLE.paintings];
      paintings[1] = change({ ...paintings[1] });
      return { ...PUZZLE, paintings };
    }

    it("names the painting missing its artist", () => {
      const puzzle = withSecondPainting(({ artist: _, ...rest }) => rest);

      expect(readPuzzle(puzzle)).toEqual(
        refused("painting 2: Missing the artist field"),
      );
    });

    it("names the painting holding a field its content type doesn't know", () => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        title: "Nighthawks",
      }));

      expect(readPuzzle(puzzle)).toEqual(
        refused("painting 2: Unknown field: title"),
      );
    });

    it.each([
      [
        "a blank artist",
        { artist: "" },
        "painting 2: artist: The artist is blank",
      ],
      [
        "a style with spaces around it",
        { style: "American realism " },
        "painting 2: style: The style has spaces around it",
      ],
      [
        "an artist over two lines",
        { artist: "Edward\nHopper" },
        "painting 2: artist: The artist runs over more than one line",
      ],
      [
        "a style of 61 characters",
        { style: "a".repeat(61) },
        "painting 2: style: The style is 61 characters, over the limit of 60",
      ],
    ])("refuses %s", (_, change, message) => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        ...change,
      }));

      expect(readPuzzle(puzzle)).toEqual(refused(message));
    });

    it.each([
      [
        "an image URL that isn't https",
        "http://ab12cd34ef56gh78.public.blob.vercel-storage.com/piicasso/2027-01-04-2.png",
        "painting 2: imageUrl: The image URL isn't https",
      ],
      [
        "an image URL on another host",
        "https://example.com/piicasso/2027-01-04-2.png",
        "painting 2: imageUrl: The image URL isn't on Vercel Blob's public storage",
      ],
      [
        "an image URL with no scheme, which would load from another host",
        "//example.com/piicasso/2027-01-04-2.png",
        "painting 2: imageUrl: The image URL is neither a URL nor a path from the site's root",
      ],
      [
        "a relative image path",
        "piicasso/2027-01-04-2.png",
        "painting 2: imageUrl: The image URL is neither a URL nor a path from the site's root",
      ],
    ])("refuses %s", (_, imageUrl, message) => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        imageUrl,
      }));

      expect(readPuzzle(puzzle)).toEqual(refused(message));
    });

    it.each([
      [
        "a word of the phrase",
        "Golden hour",
        `${BLOB}/piicasso/golden-sunset.png`,
        "golden",
      ],
      [
        "a word of the phrase in another case",
        "Golden hour",
        `${BLOB}/piicasso/Hour-Glass.png`,
        "hour",
      ],
      [
        "a word of the phrase from the site's root",
        "Golden hour",
        "/samples/golden.png",
        "golden",
      ],
      [
        "a word with an apostrophe, by its letters, once its path is decoded",
        "Don’t stop",
        `${BLOB}/piicasso/don%E2%80%99t.png`,
        "dont",
      ],
      [
        "a word joined to others by hyphens",
        "Rock-a-bye baby",
        `${BLOB}/piicasso/rock.png`,
        "rock",
      ],
    ])("refuses an image path holding %s", (_, phrase, imageUrl, word) => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        imageUrl,
      }));

      expect(readPuzzle({ ...puzzle, phrase })).toEqual(
        refused(
          `painting 2: imageUrl: The image's path holds "${word}", a word of the phrase`,
        ),
      );
    });

    it.each([
      ["a word of the phrase under four letters", "The sun", "sun.png"],
      ["escapes that don't decode", "Golden hour", "%E0%A4%A.png"],
    ])("accepts an image path holding %s", (_, phrase, fileName) => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        imageUrl: `${BLOB}/piicasso/${fileName}`,
      }));

      expect(readPuzzle({ ...puzzle, phrase }).problems).toEqual([]);
    });

    it.each([
      ["a slash", "Less is more", "/piicasso/samples/swirl.webp"],
      ["a dot", "Cobweb corner", "/piicasso/samples/cob.webp"],
    ])(
      "accepts an image path that spells a word of the phrase only across %s",
      (_, phrase, imageUrl) => {
        const puzzle = withSecondPainting((painting) => ({
          ...painting,
          imageUrl,
        }));

        expect(readPuzzle({ ...puzzle, phrase }).problems).toEqual([]);
      },
    );

    it("accepts an image path from the site's root", () => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        imageUrl: "/samples/canvas-2.png",
      }));

      expect(readPuzzle(puzzle).problems).toEqual([]);
    });

    it("accepts an artist and a style of 60 characters", () => {
      const puzzle = withSecondPainting((painting) => ({
        ...painting,
        artist: "a".repeat(60),
        style: "b".repeat(60),
      }));

      expect(readPuzzle(puzzle).problems).toEqual([]);
    });
  });
});
