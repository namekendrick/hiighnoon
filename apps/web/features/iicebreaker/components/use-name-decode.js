import { useMemo } from "react";

import { useReducedMotion } from "@workspace/ui/hooks/use-reduced-motion";

import { useFrameClock } from "@/features/iicebreaker/components/use-frame-clock";
import {
  NAME_DECODE_MS,
  nameDecode,
} from "@/features/iicebreaker/lib/name-decode";

/**
 * What `name` shows as it decodes from `revealedAt`, a moment on the clock of
 * `performance.now()`, or `null` while its author isn't revealed. A name
 * revealed at `-Infinity`, before the screen showed its answer, shows plain at
 * once.
 *
 * @param {string} name
 * @param {number | null} revealedAt
 * @returns {import("@/features/iicebreaker/lib/name-decode").NameFrame | null}
 */
export function useNameDecode(name, revealedAt) {
  const reducedMotion = useReducedMotion();
  const decode = useMemo(() => nameDecode(name), [name]);
  // The clock runs with reduced motion too, which still shows the name in
  // rainbow for a while, and so that motion turned back on doesn't find it
  // stopped partway.
  const now = useFrameClock(revealedAt, NAME_DECODE_MS);

  return revealedAt === null
    ? null
    : decode(now - revealedAt, { reducedMotion });
}
