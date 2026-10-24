"use client";

import { useRef, useState } from "react";

import { hourOrNoon } from "@workspace/ui/lib/local-hour";
import { cn } from "@workspace/ui/lib/utils";

import { clamp } from "@/features/games/lib/clamp";
import {
  EVENING,
  MORNING,
  arcHalfSpan,
  hourAcross,
  hourAfterKey,
  sunAcross,
  sunProgress,
} from "@/features/games/lib/sun";
import { clockTime } from "@/features/games/lib/time-of-day";

/**
 * @typedef {import("@workspace/ui/lib/local-hour").LocalHour} LocalHour
 */

/**
 * The sun on its dashed arc across the hero, at `hour`, or waiting at noon out
 * of reach while `hour` is null. Dragging it or pressing its keys calls
 * `onTravel` with the hour to show, and double-clicking it calls `onReturn`.
 *
 * @param {{
 *   hour: LocalHour | null,
 *   onTravel: (hour: LocalHour) => void,
 *   onReturn: () => void,
 *   sunRef?: import("react").Ref<HTMLDivElement>,
 * }} props `sunRef` reaches the sun itself.
 */
export function SunArc({ hour, onTravel, onReturn, sunRef }) {
  const arcRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const grabbedAt = useRef(0);
  const [dragging, setDragging] = useState(false);
  const shown = hourOrNoon(hour);
  const progress = sunProgress(shown);

  /**
   * @param {import("react").PointerEvent} event
   * @returns {{ across: number, halfSpan: number }} `across` runs from the
   *   arc's left end at 0 to its right end at 1.
   */
  function pointerOnArc(event) {
    const { left, width, height } = arcRef.current.getBoundingClientRect();
    return {
      across: (event.clientX - left) / width,
      halfSpan: arcHalfSpan(width, height),
    };
  }

  return (
    <div
      ref={arcRef}
      // The arc's ends sit half a sun and its rays above the hero's bottom, so
      // the sun resting there shows whole, clear of the game cards. Wide
      // screens get a shallow arc of a circle; phones get a semicircle as
      // large as the hero's height allows.
      className="pointer-events-none absolute bottom-(--sun-reach) left-1/2 aspect-[calc(2*sin(var(--arc-half))/(1-cos(var(--arc-half))))] w-[min(960px,100%-2*var(--sun-reach))] -translate-x-1/2 [--arc-half:42deg] [--sun-reach:calc(var(--sun-size)*(0.5+0.32))] [--sun-size:68px] max-md:w-[min(2*(100cqh-2*var(--sun-reach)),100%-2*var(--sun-reach))] max-md:[--arc-half:90deg] max-md:[--sun-size:48px]"
    >
      {/* The whole circle, cut off below the arc's ends. The outsets leave room
          for the stroke where it crosses the arc's top and sides. */}
      <div
        aria-hidden="true"
        className="absolute -inset-x-[4px] -top-[4px] bottom-0 overflow-hidden"
      >
        <svg className="absolute top-[4px] left-1/2 aspect-square w-[calc((100%-8px)/sin(var(--arc-half)))] -translate-x-1/2 overflow-visible">
          <circle
            cx="50%"
            cy="50%"
            r="50%"
            fill="none"
            strokeWidth={2}
            strokeDasharray="2 9"
            strokeLinecap="round"
            className="stroke-sun-arc"
          />
        </svg>
      </div>
      <div
        ref={sunRef}
        role="slider"
        tabIndex={0}
        aria-label="Time of day"
        aria-valuemin={MORNING}
        aria-valuemax={EVENING}
        aria-valuenow={clamp(shown, MORNING, EVENING)}
        aria-valuetext={clockTime(shown)}
        inert={hour === null}
        data-dragging={dragging}
        style={{ "--sun-progress": progress }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const { across, halfSpan } = pointerOnArc(event);
          // Where on the sun it was grabbed, so it doesn't jump to centre
          // itself under the pointer.
          grabbedAt.current = across - sunAcross(progress, halfSpan);
          setDragging(true);
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          const { across, halfSpan } = pointerOnArc(event);
          onTravel(hourAcross(across - grabbedAt.current, halfSpan));
        }}
        onLostPointerCapture={() => setDragging(false)}
        onDoubleClick={onReturn}
        onKeyDown={(event) => {
          // Leaves the browser's own shortcuts, such as back, alone.
          if (event.altKey || event.ctrlKey || event.metaKey) return;
          const next = hourAfterKey(shown, event.key);
          if (next === null) return;
          event.preventDefault();
          onTravel(next);
        }}
        // On the circle, the sun sits `--arc-half` times (1 - 2 × progress)
        // from the top.
        className="group/sun focus-visible:focus-band duration-sky ease-soft pointer-events-auto absolute top-[calc(100%*(1-cos(var(--arc-half)*(1-2*var(--sun-progress))))/(1-cos(var(--arc-half))))] left-[calc(50%-50%*sin(var(--arc-half)*(1-2*var(--sun-progress)))/sin(var(--arc-half)))] size-(--sun-size) -translate-1/2 cursor-grab touch-none rounded-full transition-[--sun-progress] select-none data-[dragging=true]:cursor-grabbing data-[dragging=true]:transition-none"
      >
        <span className="sun-rays animate-turn pointer-events-none absolute -inset-[32%] dark:hidden" />
        <span className="shadow-sun from-sun-highlight via-sun to-sun-deep absolute inset-0 rounded-full bg-radial-[circle_at_35%_30%] via-55% dark:hidden" />
        <span className="moon shadow-moon absolute inset-[6%] hidden rounded-full dark:block" />
        {!dragging && (
          <span
            aria-hidden="true"
            className={cn(
              "bg-chip text-chip-ink rounded-pill font-750 pointer-events-none absolute top-1/2 -translate-y-1/2 px-[9px] py-[4px] text-[12px] whitespace-nowrap opacity-0 transition-opacity duration-300 group-hover/sun:opacity-100",
              // On the right half of the arc, the hint sits on the sun's left,
              // so it stays on the page at the evening end.
              progress > 0.5
                ? "right-[calc(100%+16px)]"
                : "left-[calc(100%+16px)]",
            )}
          >
            drag me
          </span>
        )}
      </div>
    </div>
  );
}
