/**
 * Fills an array with random values and returns it, as
 * `crypto.getRandomValues` does.
 *
 * @typedef {(array: Uint32Array) => Uint32Array} RandomSource
 */

const RANDOM_RANGE = 2 ** 32;

/**
 * @param {number} count
 * @param {RandomSource} random
 * @returns {number} From 0 up to `count`, each as likely as any other.
 */
export function randomIndex(count, random) {
  // The values from here up would make the first indexes likelier than the
  // rest, so each is drawn again.
  const firstBiasedValue = RANDOM_RANGE - (RANDOM_RANGE % count);
  for (;;) {
    const [value] = random(new Uint32Array(1));
    if (value < firstBiasedValue) return value % count;
  }
}

/**
 * @template T
 * @param {readonly T[]} items
 * @param {RandomSource} random
 * @returns {T[]} The items in a random order.
 */
export function shuffled(items, random) {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last -= 1) {
    const other = randomIndex(last + 1, random);
    [result[last], result[other]] = [result[other], result[last]];
  }
  return result;
}
