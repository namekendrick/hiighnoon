import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * @typedef {import("./generate.js").Puzzle} Puzzle
 */

const REVIEWS_FOLDER = fileURLToPath(new URL("../reviews/", import.meta.url));

/** @type {Record<string, string>} */
const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Markup that `html` built, which goes into a page as it is. */
class Markup {
  /** @param {string} text */
  constructor(text) {
    this.text = text;
  }
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function markupOf(value) {
  if (value instanceof Markup) return value.text;
  if (Array.isArray(value)) return value.map(markupOf).join("");
  return String(value).replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

/**
 * A template tag that escapes every value put into the template, but for
 * markup it built itself, so that no text the language model wrote can become
 * markup.
 *
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {Markup}
 */
function html(strings, ...values) {
  return new Markup(
    strings.reduce(
      (markup, string, index) => markup + markupOf(values[index - 1]) + string,
    ),
  );
}

/**
 * @param {Puzzle["paintings"][number]} painting
 * @param {number} index
 * @returns {Markup}
 */
function paintingItem({ imageUrl, artist, style, take, imagePrompt }, index) {
  const name = `Painting ${index + 1}: ${artist}, ${style}`;
  return html` <li>
    <a href="${imageUrl}"><img src="${imageUrl}" alt="${name}" /></a>
    <h3>${name}</h3>
    ${take ? html`<p>Take: ${take}</p>` : ""}
    ${imagePrompt ? html`<p class="image-prompt">${imagePrompt}</p>` : ""}
  </li>`;
}

/**
 * @param {Puzzle} puzzle
 * @returns {Markup}
 */
function puzzleSection({ date, phrase, paintings }) {
  return html` <section>
    <h2>${date}: "${phrase}"</h2>
    <ol>
      ${paintings.map(paintingItem)}
    </ol>
  </section>`;
}

/**
 * @param {Puzzle[]} puzzles
 * @param {string} ranAt
 * @returns {string}
 */
function reviewPage(puzzles, ranAt) {
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>piicasso's run of ${ranAt}</title>
        <style>
          :root {
            color-scheme: light dark;
            font-family: system-ui, sans-serif;
            line-height: 1.5;
          }
          body {
            max-width: 80rem;
            margin: 0 auto;
            padding: 2rem 1rem;
          }
          section {
            margin-block-end: 3rem;
          }
          ol {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr));
            gap: 2rem;
            margin: 0;
            padding: 0;
            list-style: none;
          }
          img {
            display: block;
            width: 100%;
            height: auto;
          }
          h3,
          p {
            margin: 0.5rem 0 0;
          }
          h3 {
            font-size: 1rem;
          }
          .image-prompt {
            font-size: 0.875rem;
            white-space: pre-wrap;
          }
        </style>
      </head>
      <body>
        <h1>piicasso's run of ${ranAt}</h1>
        ${puzzles.map(puzzleSection)}
      </body>
    </html> `.text;
}

/**
 * Writes a page showing a run's puzzles, for the author to review in a
 * browser, as a file of its own named by the moment. A painting without a take
 * or image prompt, such as one that a one-painting re-make left alone, shows
 * just its artist and style.
 *
 * @param {Puzzle[]} puzzles
 * @param {{ moment: Date, folder?: string }} options `folder` stands in for
 *   the reviews folder.
 * @returns {Promise<string>} The page's path.
 */
export async function writeReviewPage(
  puzzles,
  { moment, folder = REVIEWS_FOLDER },
) {
  const [day, time] = moment.toISOString().slice(0, 19).split("T");
  const file = path.join(folder, `${day}T${time.replaceAll(":", "-")}Z.html`);
  await mkdir(folder, { recursive: true });
  await writeFile(file, reviewPage(puzzles, `${day} ${time} UTC`));
  return file;
}
