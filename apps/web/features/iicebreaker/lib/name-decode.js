import { charactersOf } from "@/features/iicebreaker/lib/characters";

/**
 * @typedef {import("@/features/iicebreaker/lib/reveal").RandomSource} RandomSource
 */

/**
 * What a revealed author's name shows at a moment of its decode.
 *
 * @typedef {object} NameFrame
 * @property {string} text
 * @property {boolean} isDecoded Whether the decode is done with the name, so
 *   that it shows whole from then on.
 * @property {boolean} isRainbow Whether it sweeps in rainbow.
 * @property {boolean} isPlaying Whether the decode still plays, from its
 *   scramble to the end of its rainbow. Nothing plays with reduced motion.
 */

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const SCRAMBLE_MS = 2000;
const DECODING_MS = 3000;
const DECODED_MS = SCRAMBLE_MS + DECODING_MS;
const RAINBOW_MS = 2000;
const REDRAW_MS = 100;
const REDRAWS = DECODED_MS / REDRAW_MS;

export const NAME_DECODE_MS = DECODED_MS + RAINBOW_MS;

/**
 * The decode of a revealed author's `name`, with its letters drawn once from
 * `randomSource`: a function from the time since the author was revealed, in
 * ms, to what the name shows then. With reduced motion, the name shows whole
 * at once, in rainbow for as long as the decode's rainbow lasts.
 *
 * @param {string} name
 * @param {RandomSource} [randomSource] The platform's cryptographic source by
 *   default.
 * @returns {(elapsed: number, options?: { reducedMotion?: boolean }) => NameFrame}
 */
export function nameDecode(
  name,
  randomSource = (array) => crypto.getRandomValues(array),
) {
  const characters = charactersOf(name);
  const values = randomSource(new Uint32Array(REDRAWS * characters.length));

  return (elapsed, { reducedMotion = false } = {}) => {
    if (reducedMotion)
      return {
        text: name,
        isDecoded: true,
        isRainbow: elapsed < RAINBOW_MS,
        isPlaying: false,
      };
    if (elapsed >= DECODED_MS)
      return {
        text: name,
        isDecoded: true,
        isRainbow: elapsed < NAME_DECODE_MS,
        isPlaying: elapsed < NAME_DECODE_MS,
      };

    const redraw = Math.max(0, Math.floor(elapsed / REDRAW_MS));
    const decodedCount = Math.ceil(
      ((elapsed - SCRAMBLE_MS) * characters.length) / DECODING_MS,
    );

    return {
      text: characters
        .map((character, index) =>
          index < decodedCount || character.trim() === ""
            ? character
            : // The remainder makes the first letters likelier by about one
              // part in a hundred million, which a scramble can't show.
              LETTERS[
                values[redraw * characters.length + index] % LETTERS.length
              ],
        )
        .join(""),
      isDecoded: false,
      isRainbow: false,
      isPlaying: true,
    };
  };
}
