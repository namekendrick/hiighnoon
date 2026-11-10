import * as z from "zod";

import { LINE_BREAK, lineOfText } from "./line-of-text.js";

export const MAX_PHRASE_LENGTH = 40;
export const MAX_WORD_LENGTH = 12;
const PAINTINGS_PER_PUZZLE = 3;
const MAX_ARTIST_OR_STYLE_LENGTH = 60;
const MIN_REVEALING_WORD_LENGTH = 4;

/** The punctuation marks a phrase may hold. */
export const PHRASE_MARKS = ["'", "’", "-", ",", ".", "?", "!", "&"];

const LETTER_OR_SPACE = /[A-Za-z ]/;
const PHRASE_CHARACTERS_ALLOWED = `the letters A to Z, spaces and ${PHRASE_MARKS.join(" ")}`;
const VISIBLE_CHARACTER = /[\p{L}\p{N}\p{P}\p{S}]/u;

/**
 * @param {string} character
 * @returns {string} The character in quotes, or its code point when it can't
 *   be seen, such as `U+00A0` for a no-break space.
 */
function describeCharacter(character) {
  if (VISIBLE_CHARACTER.test(character)) return `"${character}"`;
  const codePoint = character.codePointAt(0) ?? 0;
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, "0")}`;
}

// A phrase must be playable: a keyboard of A to Z guesses its letters, its
// punctuation shows from the start, and its tiles fit a 375px screen without
// breaking a word.
const phrase = lineOfText("phrase", MAX_PHRASE_LENGTH)
  .refine((text) => !text.includes("  "), "The phrase has two spaces in a row")
  .superRefine((text, ctx) => {
    const refused = new Set(
      [...text].filter(
        (character) =>
          !LETTER_OR_SPACE.test(character) &&
          !PHRASE_MARKS.includes(character) &&
          !LINE_BREAK.test(character),
      ),
    );
    for (const character of refused) {
      ctx.addIssue({
        code: "custom",
        message: `The phrase holds ${describeCharacter(character)}, but only ${PHRASE_CHARACTERS_ALLOWED} are allowed`,
      });
    }
  })
  .refine((text) => /[A-Za-z]/.test(text), "The phrase has no letters")
  .superRefine((text, ctx) => {
    for (const word of text.split(" ")) {
      const length = [...word].length;
      if (length > MAX_WORD_LENGTH) {
        ctx.addIssue({
          code: "custom",
          message: `The word "${word}" is ${length} characters, over the limit of ${MAX_WORD_LENGTH}`,
        });
      }
    }
  });

/**
 * @param {string} text
 * @returns {string[]} Why the content check refuses the phrase, in its words,
 *   or nothing for a playable phrase.
 */
export function phraseProblems(text) {
  const { error } = phrase.safeParse(text);
  return error ? error.issues.map(({ message }) => message) : [];
}

const BLOB_PUBLIC_HOST = /^[^.]+\.public\.blob\.vercel-storage\.com$/;
const SITE_ROOT = "https://site.invalid";

/**
 * @param {string} text
 * @param {string} [base]
 * @returns {URL | null}
 */
function parseUrl(text, base) {
  try {
    return new URL(text, base);
  } catch {
    return null;
  }
}

/**
 * Where a painting's image is: an https URL on Vercel Blob's public storage,
 * where real paintings live, or a path from the site's root, for the sample
 * paintings committed with the web app.
 *
 * @param {string} imageUrl
 * @returns {{ url: URL } | { problem: string }}
 */
function locateImage(imageUrl) {
  // Compared by origin, because a path that starts `//`, or that the URL
  // parser turns into one, loads from another host.
  const fromRoot = imageUrl.startsWith("/")
    ? parseUrl(imageUrl, SITE_ROOT)
    : null;
  if (fromRoot?.origin === SITE_ROOT) return { url: fromRoot };

  const url = parseUrl(imageUrl);
  if (!url) {
    return {
      problem: "The image URL is neither a URL nor a path from the site's root",
    };
  }
  if (url.protocol !== "https:") {
    return { problem: "The image URL isn't https" };
  }
  if (!BLOB_PUBLIC_HOST.test(url.host)) {
    return { problem: "The image URL isn't on Vercel Blob's public storage" };
  }
  return { url };
}

/**
 * The words of a phrase that an image's path mustn't hold: those of four
 * letters or more, split at spaces and hyphens and kept to their letters in
 * lowercase, so "Don't" is `dont` and "Rock-a-bye" gives `rock`.
 *
 * @param {string} text
 * @returns {string[]}
 */
function revealingWords(text) {
  const words = text
    .toLowerCase()
    .split(/[\s-]+/)
    .map((word) => word.replace(/[^a-z]/g, ""))
    .filter((word) => word.length >= MIN_REVEALING_WORD_LENGTH);
  return [...new Set(words)];
}

/**
 * @param {string} path
 * @returns {string[]} The letters of each segment of the decoded path, split
 *   at `/` and `.`, in lowercase, so a word split by dashes, underscores or
 *   escapes still shows, but none runs on from one segment into the next.
 */
function lettersOfSegments(path) {
  let decoded;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    decoded = path;
  }
  return decoded
    .toLowerCase()
    .split(/[/.]/)
    .map((segment) => segment.replace(/[^a-z]/g, ""));
}

/**
 * @param {string} text A phrase.
 * @param {string} path An image URL's path.
 * @returns {string[]} The phrase's words that the path holds, any of which
 *   makes the content check refuse the image URL.
 */
export function phraseWordsInPath(text, path) {
  const segments = lettersOfSegments(path);
  return revealingWords(text).filter((word) =>
    segments.some((letters) => letters.includes(word)),
  );
}

const painting = z.strictObject({
  imageUrl: z.string().superRefine((imageUrl, ctx) => {
    const located = locateImage(imageUrl);
    if ("problem" in located) {
      ctx.addIssue({ code: "custom", message: located.problem });
    }
  }),
  artist: lineOfText("artist", MAX_ARTIST_OR_STYLE_LENGTH),
  style: lineOfText("style", MAX_ARTIST_OR_STYLE_LENGTH),
});

/** @type {import("./content-types.js").ContentType} */
export const piicasso = {
  slug: "piicasso",
  fields: z
    .strictObject({
      phrase,
      // A refinement rather than .length(), which Zod also runs on anything
      // with a length, such as a string in place of the list.
      paintings: z
        .array(painting)
        .refine((paintings) => paintings.length === PAINTINGS_PER_PUZZLE, {
          error: (issue) =>
            `The puzzle has ${issue.input.length} paintings, not ${PAINTINGS_PER_PUZZLE}`,
        }),
    })
    // Zod runs this even after problems it can carry on from, such as a phrase
    // that breaks a rule or the wrong number of paintings, so it checks
    // whatever paintings there are and leaves a refused image URL to its own
    // problem.
    .superRefine((puzzle, ctx) => {
      puzzle.paintings.forEach(({ imageUrl }, index) => {
        const located = locateImage(imageUrl);
        if ("problem" in located) return;
        const path = located.url.pathname;
        for (const word of phraseWordsInPath(puzzle.phrase, path)) {
          ctx.addIssue({
            code: "custom",
            path: ["paintings", index, "imageUrl"],
            message: `The image's path holds "${word}", a word of the phrase`,
          });
        }
      });
    }),
  table: "PiicassoPuzzle",
  itemNames: { paintings: "painting" },
};
