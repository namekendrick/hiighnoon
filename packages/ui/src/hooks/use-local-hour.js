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
 * The browser's local hour, fractional, refreshed as each minute turns. It's
 * null on the server and while hydrating, so the first render matches the
 * server's, and null while `enabled` is false.
 *
 * @param {boolean} [enabled]
 * @returns {number | null}
 */
export function useLocalHour(enabled = true) {
  const minute = useSyncExternalStore(
    enabled ? subscribeToClock : subscribeToNothing,
    enabled ? readMinute : readNothing,
    readNothing,
  );
  if (minute === null) return null;

  const now = new Date(minute * MINUTE);
  return now.getHours() + now.getMinutes() / 60;
}
