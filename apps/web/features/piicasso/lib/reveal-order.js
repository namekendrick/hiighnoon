/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} ViewedPuzzle
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").Cell} Cell
 */

/**
 * Where a tile is in the phrase.
 *
 * @typedef {object} TilePosition
 * @property {number} word The index of its word.
 * @property {number} cell Its index among its word's cells.
 */

/**
 * The tiles a guess's reply newly fills, in reading order, which is the order
 * they flip over in.
 *
 * @param {ViewedPuzzle} before As the player saw it before the guess.
 * @param {ViewedPuzzle} after As the reply gives it.
 * @returns {TilePosition[]}
 */
export function revealOrder(before, after) {
  return after.words.flatMap((cells, word) =>
    cells.flatMap((each, cell) =>
      isFilled(each) && !isFilled(before.words[word][cell])
        ? [{ word, cell }]
        : [],
    ),
  );
}

/**
 * @param {Cell} cell
 * @returns {boolean} Whether it's a tile showing its letter.
 */
function isFilled(cell) {
  return cell.kind === "tile" && cell.letter !== null;
}
