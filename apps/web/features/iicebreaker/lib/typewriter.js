import { charactersOf } from "@/features/iicebreaker/lib/characters";

const CHARACTER_MS = 50;

export const LONGEST_TYPING_MS = 1500;

/**
 * The start of `text` that has typed out `elapsed` ms after it began, a whole
 * character every `CHARACTER_MS`, sped up for longer text so that it all types
 * within `LONGEST_TYPING_MS`. With reduced motion, it's all there at once.
 *
 * @param {string} text
 * @param {number} elapsed
 * @param {{ reducedMotion?: boolean }} [options]
 * @returns {string}
 */
export function typewriter(text, elapsed, { reducedMotion = false } = {}) {
  const characters = charactersOf(text);
  const duration = Math.min(
    characters.length * CHARACTER_MS,
    LONGEST_TYPING_MS,
  );
  const count =
    reducedMotion || elapsed >= duration
      ? characters.length
      : Math.max(0, Math.floor((elapsed * characters.length) / duration));

  return characters.slice(0, count).join("");
}
