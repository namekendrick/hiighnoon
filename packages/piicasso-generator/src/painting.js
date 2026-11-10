import { settleAll } from "./settle-all.js";

const MOST_TRIES = 3;

/**
 * Paints a puzzle's paintings at the same time, each from its image prompt,
 * and has the language model check each for writing. A painting with writing
 * is made again from the same image prompt, up to three tries in all, and
 * writing on the last try fails the puzzle.
 *
 * @param {Pick<import("./services/index.js").Services, "painter" | "languageModel">} services
 * @param {{ number: number, imagePrompt: string }[]} paintings Each painting
 *   to make, with its number in the puzzle, counted from 1, which isn't its
 *   place in this list when a re-make makes just one.
 * @param {object} progress
 * @param {(number: number, attempt: number) => void} progress.onPainted
 *   Called as each painting is made, with its attempt, counted from 1.
 * @param {(number: number, writing: string[]) => void} progress.onChecked
 *   Called as each painting is checked, with the writing found in it.
 * @returns {Promise<import("./services/index.js").Painting[]>} The paintings,
 *   in order, none holding writing.
 */
export function paintAll(
  { painter, languageModel },
  paintings,
  { onPainted, onChecked },
) {
  return settleAll(
    paintings.map(async ({ number, imagePrompt }) => {
      for (let attempt = 1; ; attempt += 1) {
        const painting = await painter.paint(imagePrompt);
        onPainted(number, attempt);
        const writing = await languageModel.findWriting(painting);
        onChecked(number, writing);
        if (writing.length === 0) return painting;
        if (attempt === MOST_TRIES) {
          throw new Error(
            `Painting ${number} held writing on all ${MOST_TRIES} tries`,
          );
        }
      }
    }),
  );
}
