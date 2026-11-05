import { useEffect, useState } from "react";

/**
 * The moment of the latest frame, on the clock of `performance.now()`, drawn
 * each frame from `startedAt` until `duration` has passed. It stands still
 * while `startedAt` is `null`.
 *
 * @param {number | null} startedAt
 * @param {number} duration In ms.
 * @returns {number}
 */
export function useFrameClock(startedAt, duration) {
  const [now, setNow] = useState(() => performance.now());

  useEffect(() => {
    if (startedAt === null) return;

    let frame = requestAnimationFrame(function draw(time) {
      setNow(time);
      if (time - startedAt < duration) frame = requestAnimationFrame(draw);
    });

    return () => cancelAnimationFrame(frame);
  }, [startedAt, duration]);

  return now;
}
