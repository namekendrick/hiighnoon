const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * The characters of `text`, each what a reader sees as one, so an emoji or a
 * letter with its accent stays whole.
 *
 * @param {string} text
 * @returns {string[]}
 */
export function charactersOf(text) {
  return Array.from(graphemes.segment(text), ({ segment }) => segment);
}
