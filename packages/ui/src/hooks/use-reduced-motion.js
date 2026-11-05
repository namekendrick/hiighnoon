import { useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** @param {() => void} onChange */
function subscribe(onChange) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/**
 * Whether the player prefers reduced motion, by the media query the hub's
 * stylesheet stops animation with. It's false on the server and while
 * hydrating, so the first render matches the server's.
 *
 * @returns {boolean}
 */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}
