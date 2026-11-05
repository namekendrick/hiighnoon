import { charactersOf } from "@/features/iicebreaker/lib/characters";

/**
 * @typedef {object} AnswerSize Font sizes, in px.
 * @property {number} phone Below 768px.
 * @property {number} wide From 768px.
 */

const STEPS = [
  { upTo: 20, size: { phone: 60, wide: 72 } },
  { upTo: 50, size: { phone: 48, wide: 60 } },
  { upTo: 100, size: { phone: 36, wide: 48 } },
  { upTo: 150, size: { phone: 30, wide: 36 } },
  { upTo: 250, size: { phone: 24, wide: 30 } },
  { upTo: 400, size: { phone: 20, wide: 24 } },
  { upTo: Infinity, size: { phone: 18, wide: 20 } },
];

// The answer's width on a phone 375px wide, inside the page's gutters and its
// panel's padding and border, in px.
const PHONE_WIDTH = 301;

// Wider, in ems, than the average character of 99 in 100 words set in
// iicebreaker's semibold face.
const CHARACTER_WIDTH = 0.6;

/**
 * The size an answer shows at, which steps down as it gets longer so that the
 * longest answer stays readable on a phone, and on a phone further, until its
 * longest word fits across without breaking. Characters are counted whole.
 *
 * @param {string} text
 * @returns {AnswerSize}
 */
export function answerSizeOf(text) {
  const length = charactersOf(text).length;
  const step = STEPS.findIndex(({ upTo }) => length <= upTo);
  const longestWord = Math.max(
    ...text.split(/\s+/).map((word) => charactersOf(word).length),
  );
  const phoneStep =
    STEPS.slice(step).find(
      ({ size }) => longestWord * CHARACTER_WIDTH * size.phone <= PHONE_WIDTH,
    ) ?? STEPS.at(-1);

  return { phone: phoneStep.size.phone, wide: STEPS[step].size.wide };
}
