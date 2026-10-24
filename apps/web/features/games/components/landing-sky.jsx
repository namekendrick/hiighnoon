"use client";

import { createContext, useContext, useState } from "react";

import { SkyBackdrop } from "@workspace/ui/components/sky-backdrop";
import { useCurrentMinute } from "@workspace/ui/hooks/use-current-minute";
import { localHourAt } from "@workspace/ui/lib/local-hour";

/**
 * @typedef {import("@workspace/ui/lib/local-hour").LocalHour} LocalHour
 * @typedef {object} ShownTime
 * @property {Date | null} now The browser's clock to the minute, or null until
 *   it's known.
 * @property {LocalHour | null} hour The hour the landing page shows: the
 *   clock's, or the one the player has travelled to. Null until the clock is
 *   known.
 * @property {boolean} travelling Whether the player has moved the sun away
 *   from now.
 * @property {(hour: LocalHour) => void} travelTo
 * @property {() => void} returnToNow
 */

/** @type {import("react").Context<ShownTime | null>} */
const ShownTimeContext = createContext(null);

/**
 * The landing page's sky, at the hour its hero shows: the browser's clock,
 * until the player moves the sun to another hour. Nothing is saved, so a
 * reload returns to now.
 *
 * @param {import("react").ComponentProps<"div">} props
 */
export function LandingSky({ children, ...props }) {
  const now = useCurrentMinute();
  const [travelledTo, setTravelledTo] = useState(
    /** @type {LocalHour | null} */ (null),
  );
  const hour = travelledTo ?? (now && localHourAt(now));

  return (
    <ShownTimeContext.Provider
      value={{
        now,
        hour,
        travelling: travelledTo !== null,
        travelTo: setTravelledTo,
        returnToNow: () => setTravelledTo(null),
      }}
    >
      <SkyBackdrop hour={hour} {...props}>
        {children}
      </SkyBackdrop>
    </ShownTimeContext.Provider>
  );
}

/** @returns {ShownTime} */
export function useShownTime() {
  const shownTime = useContext(ShownTimeContext);
  if (!shownTime) {
    throw new Error("useShownTime must be used within a LandingSky.");
  }

  return shownTime;
}
