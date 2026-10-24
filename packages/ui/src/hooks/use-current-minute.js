import { useSyncExternalStore } from "react";

const MINUTE = 60_000;

function subscribeToClock(onTick) {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
}

function subscribeToNothing() {
  return () => {};
}

const readMinute = () => Math.floor(Date.now() / MINUTE);
const readNothing = () => null;

/**
 * The browser's clock to the minute, as the instant the current minute began,
 * refreshed as each minute turns. It's null on the server and while
 * hydrating, so the first render matches the server's, and null while
 * `enabled` is false.
 *
 * @param {boolean} [enabled]
 * @returns {Date | null}
 */
export function useCurrentMinute(enabled = true) {
  const minute = useSyncExternalStore(
    enabled ? subscribeToClock : subscribeToNothing,
    enabled ? readMinute : readNothing,
    readNothing,
  );

  return minute === null ? null : new Date(minute * MINUTE);
}
