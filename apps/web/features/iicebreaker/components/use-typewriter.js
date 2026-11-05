import { useReducedMotion } from "@workspace/ui/hooks/use-reduced-motion";

import { useFrameClock } from "@/features/iicebreaker/components/use-frame-clock";
import {
  LONGEST_TYPING_MS,
  typewriter,
} from "@/features/iicebreaker/lib/typewriter";

/**
 * The start of `text` that has typed out since `startedAt`, a moment on the
 * clock of `performance.now()`, or all of it for a player who prefers reduced
 * motion. Text that changes types on from the same moment, so an edit that
 * arrives once the typing has finished shows whole.
 *
 * @param {string} text
 * @param {number} startedAt
 * @returns {string}
 */
export function useTypewriter(text, startedAt) {
  const reducedMotion = useReducedMotion();
  // The clock runs until any text would have typed out, not only this one,
  // and runs with reduced motion too, so that neither a longer edit nor motion
  // turned back on finds it stopped partway.
  const now = useFrameClock(startedAt, LONGEST_TYPING_MS);

  return typewriter(text, now - startedAt, { reducedMotion });
}
