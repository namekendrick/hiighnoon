import { phraseWordsInPath } from "@workspace/content";

import { randomIndex } from "./random.js";
import { settleAll } from "./settle-all.js";

/**
 * @typedef {import("./services/index.js").Painting} Painting
 * @typedef {import("./random.js").RandomSource} RandomSource
 */

const FOLDER = "piicasso";
const NAME_CHARACTERS = "abcdefghijklmnopqrstuvwxyz0123456789";
const NAME_LENGTH = 12;

// A random name holds a given four-letter word about once in 80,000 draws, so
// a path that still holds a word of the phrase after this many draws holds it
// in its folder or extension, which no draw changes.
const MOST_DRAWS = 10;

/**
 * @param {Painting} painting
 * @param {RandomSource} random
 * @returns {string}
 */
function drawPath(painting, random) {
  const name = Array.from(
    { length: NAME_LENGTH },
    () => NAME_CHARACTERS[randomIndex(NAME_CHARACTERS.length, random)],
  ).join("");
  return `${FOLDER}/${name}.${painting.format}`;
}

/**
 * @param {string} phrase
 * @param {string[]} paths
 * @returns {number[]} The indexes of the paths that hold a word of the phrase.
 */
function pathsHoldingWords(phrase, paths) {
  return paths.flatMap((path, index) =>
    phraseWordsInPath(phrase, path).length > 0 ? [index] : [],
  );
}

/**
 * A random path in the piicasso folder for each painting, drawn again until
 * none holds a word of the phrase.
 *
 * @param {string} phrase
 * @param {Painting[]} paintings
 * @param {RandomSource} random
 * @returns {string[]}
 */
function drawPaths(phrase, paintings, random) {
  const paths = paintings.map((painting) => drawPath(painting, random));
  for (let draws = 1; ; draws += 1) {
    const holding = pathsHoldingWords(phrase, paths);
    if (holding.length === 0) return paths;
    if (draws === MOST_DRAWS) {
      throw new Error(
        `Every path drawn for painting ${holding[0] + 1}, such as ${paths[holding[0]]}, holds a word of the phrase`,
      );
    }
    for (const index of holding) {
      paths[index] = drawPath(paintings[index], random);
    }
  }
}

/**
 * Deletes what a failed puzzle uploaded.
 *
 * @param {import("./services/index.js").Storage} storage
 * @param {string[]} urls
 * @returns {Promise<string[]>} The URLs that couldn't be deleted.
 */
export async function deleteUploads(storage, urls) {
  const results = await Promise.allSettled(
    urls.map((url) => storage.delete(url)),
  );
  return urls.filter((_, index) => results[index].status === "rejected");
}

/**
 * Uploads a puzzle's paintings at the same time, each under a random name in
 * the piicasso folder that holds no word of the phrase. Each upload's URL goes
 * in `uploads` as soon as it's made, so whatever fails later can delete it.
 *
 * @param {import("./services/index.js").Storage} storage
 * @param {object} puzzle
 * @param {string} puzzle.phrase
 * @param {Painting[]} puzzle.paintings
 * @param {object} options
 * @param {RandomSource} options.random
 * @param {string[]} options.uploads
 * @param {(index: number, url: string) => void} options.onStored Called as
 *   each painting is stored.
 * @returns {Promise<string[]>} Each painting's URL, in order.
 */
export async function storePaintings(
  storage,
  { phrase, paintings },
  { random, uploads, onStored },
) {
  const paths = drawPaths(phrase, paintings, random);
  return settleAll(
    paintings.map(async (painting, index) => {
      const { url } = await storage.upload(paths[index], painting);
      uploads.push(url);
      onStored(index, url);
      return url;
    }),
  );
}
