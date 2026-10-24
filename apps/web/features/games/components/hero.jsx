"use client";

import { RotateCcw } from "lucide-react";
import { useRef } from "react";

import { cn } from "@workspace/ui/lib/utils";

import { useShownTime } from "@/features/games/components/landing-sky";
import { SunArc } from "@/features/games/components/sun-arc";
import { clockTime, greetingAt } from "@/features/games/lib/time-of-day";
import { gamesToday, untilNextDate } from "@/features/games/lib/todays-line";

/**
 * @typedef {import("@/features/games/lib/registry").Game} Game
 * @typedef {import("@workspace/ui/lib/local-hour").LocalHour} LocalHour
 */

/**
 * The text waits for the browser's clock, so the server never guesses the
 * greeting.
 *
 * @param {{ games: Game[] }} props
 */
export function Hero({ games }) {
  const { now, hour, travelling, travelTo, returnToNow } = useShownTime();
  const sunRef = useRef(/** @type {HTMLDivElement | null} */ (null));

  return (
    <section className="[container-type:size] relative flex h-[clamp(200px,29svh,300px)] items-end justify-center px-[28px] pb-[22px] max-md:h-[250px] max-md:px-[16px] max-md:pb-[16px]">
      <SunArc
        hour={hour}
        onTravel={travelTo}
        onReturn={returnToNow}
        sunRef={sunRef}
      />
      {now && hour !== null && (
        <HeroText
          now={now}
          hour={hour}
          travelling={travelling}
          games={games}
          onReturn={() => {
            returnToNow();
            // The "Now" button goes as it's pressed, so focus moves to the
            // sun rather than falling back to the page.
            sunRef.current?.focus();
          }}
        />
      )}
    </section>
  );
}

/**
 * Fades in as it first renders.
 *
 * @param {{
 *   now: Date,
 *   hour: LocalHour,
 *   travelling: boolean,
 *   games: Game[],
 *   onReturn: () => void,
 * }} props
 */
function HeroText({ now, hour, travelling, games, onReturn }) {
  const gamesTodayText = gamesToday(games);

  return (
    // Positioned after the sun's arc, so the text stays in front of the sun.
    <div className="duration-sky ease-soft relative flex flex-col items-center gap-[8px] text-center transition-opacity starting:opacity-0">
      <p
        className={cn(
          "glass-pill font-650 flex items-center gap-[10px] pl-[14px] text-[14px]",
          travelling ? "py-[4px] pr-[4px]" : "py-[6px] pr-[14px]",
        )}
      >
        {clockTime(hour)} · {travelling ? "time travelling" : "your local time"}
        {travelling && (
          <button
            type="button"
            onClick={onReturn}
            className="bg-chip text-chip-ink rounded-pill font-750 inline-flex items-center gap-[5px] px-[10px] py-[3px] text-[12.5px]"
          >
            <RotateCcw aria-hidden="true" className="size-[13px]" />
            Now
          </button>
        )}
      </p>
      <h1 className="display-text text-greeting text-shadow-greeting text-balance max-md:text-[44px]">
        {greetingAt(hour)}
      </h1>
      {gamesTodayText && (
        <p className="glass-pill font-650 px-[16px] py-[7px] text-[17px]">
          {gamesTodayText} · new ones in {untilNextDate(now)}
        </p>
      )}
    </div>
  );
}
