import Link from "next/link";

import { GameLogotype } from "@workspace/ui/components/game-logotype";
import { PlayButton } from "@workspace/ui/components/play-button";
import { cn } from "@workspace/ui/lib/utils";

import {
  StatusChips,
  useCardDescription,
} from "@/features/games/components/card-description";
import { GamePreview } from "@/features/games/components/game-preview";
import { clamp } from "@/features/games/lib/clamp";

const CHIP_PLACES = [
  "top-[20px] left-[20px]",
  "top-[20px] right-[20px] @max-[380px]:hidden",
  // Reduced motion shows the third chip in its place beside the card's edge;
  // with motion it springs there from inside the card.
  "top-[44%] -right-[8px] opacity-0 motion-safe:-translate-x-[28px] motion-safe:scale-60 @max-[380px]:hidden",
];

const ACTIVE_CHIP_PLACES = [
  "motion-safe:translate-x-[-18px] motion-safe:translate-y-[-20px] motion-safe:-rotate-5",
  "motion-safe:translate-x-[16px] motion-safe:translate-y-[-22px] motion-safe:rotate-4",
  "opacity-100 motion-safe:translate-x-0 motion-safe:-rotate-3 motion-safe:scale-100",
];

const TILT_QUERY =
  "(min-width: 48rem) and (prefers-reduced-motion: no-preference)";

/**
 * While `active`, a game's card takes `growth` shares of its row, plays its
 * preview and tilts toward the pointer.
 *
 * @param {{
 *   game: import("@/features/games/lib/registry").Game,
 *   status: import("@/features/games/lib/status").CardStatus,
 *   growth: number,
 *   active?: boolean,
 *   steppedBack?: boolean,
 *   onActivate?: () => void,
 * }} props `status.chips` holds up to three chips, in order. `steppedBack` is
 *   set while another card in the row is active.
 */
export function GameCard({
  game,
  status,
  growth,
  active = false,
  steppedBack = false,
  onActivate,
}) {
  const { describedBy, kindId, taglineId, chips } = useCardDescription(
    status.chips,
  );

  /** @param {import("react").PointerEvent<HTMLAnchorElement>} event */
  function followPointer(event) {
    // A finger scrolling the page would make every card it touches active.
    if (event.pointerType === "touch") return;
    if (!active) onActivate?.();
    if (window.matchMedia(TILT_QUERY).matches) tiltToward(event);
  }

  return (
    <Link
      href={status.href}
      data-game={game.slug}
      aria-label={game.name}
      aria-describedby={describedBy}
      onPointerMove={followPointer}
      onPointerLeave={settle}
      onFocus={onActivate}
      style={{ "--growth": growth }}
      className={cn(
        "group/card text-game-ink rounded-game focus-visible:focus-band duration-game ease-spring @container relative flex-1 transition-[flex-grow,scale] perspective-[1400px] max-md:h-[460px] max-md:flex-none",
        active && "md:grow-(--growth)",
        steppedBack && "md:motion-safe:scale-97",
      )}
    >
      <div
        className={cn(
          "bg-game rounded-game shadow-game duration-settle ease-spring group-hover/card:duration-tilt absolute inset-0 overflow-hidden transition-[transform,box-shadow] group-hover/card:ease-out",
          active &&
            "shadow-game-hover rotate-x-[var(--tilt-x,0deg)] rotate-y-[var(--tilt-y,0deg)]",
        )}
      >
        <GamePreview
          game={game}
          playing={active}
          className="absolute inset-x-0 top-0 bottom-[44%]"
        />
        {/* The shade fades in over the top padding, so the text always sits
            on solid shade. */}
        <div className="from-game-shade absolute inset-x-0 bottom-0 flex flex-col items-start gap-[8px] bg-linear-to-t from-[calc(100%-120px)] to-transparent pt-[120px] pr-[118px] pb-[28px] pl-[30px] @max-[380px]:pr-[30px] @max-[380px]:pb-[112px]">
          <span
            id={kindId}
            className="bg-kind-pill text-kind-pill-ink rounded-pill font-650 max-w-full truncate px-[12px] py-[6px] text-[13px]"
          >
            {game.kind}
          </span>
          <GameLogotype
            slug={game.slug}
            name={game.name}
            className="block text-[clamp(30px,12cqi,112px)] leading-[0.95] whitespace-nowrap"
          />
          <p
            id={taglineId}
            className="max-w-[32ch] text-[16.5px] leading-[1.35] @max-[380px]:hidden"
          >
            {game.tagline}
          </p>
        </div>
        <PlayButton
          active={active}
          className="absolute right-[24px] bottom-[24px]"
        />
      </div>
      <StatusChips
        chips={chips}
        chipClassName={(index) =>
          cn(
            "duration-chip ease-spring pointer-events-none absolute transition-[translate,rotate,scale,opacity]",
            CHIP_PLACES[index],
            active && ACTIVE_CHIP_PLACES[index],
          )
        }
      />
    </Link>
  );
}

/**
 * Tilts the card so the part under the pointer sinks, the most at its edges.
 * It writes CSS variables rather than re-rendering, since it runs on every
 * pointer move.
 *
 * @param {import("react").PointerEvent<HTMLAnchorElement>} event
 */
function tiltToward(event) {
  const card = event.currentTarget;
  const { left, top, width, height } = card.getBoundingClientRect();
  // The tilted surface reaches a little past the card's box, and so can the
  // pointer.
  const across = clamp(((event.clientX - left) / width) * 2 - 1, -1, 1);
  const down = clamp(((event.clientY - top) / height) * 2 - 1, -1, 1);
  card.style.setProperty("--tilt-x", `${-down * 4.5}deg`);
  card.style.setProperty("--tilt-y", `${across * 6}deg`);
}

/** @param {import("react").PointerEvent<HTMLAnchorElement>} event */
function settle(event) {
  event.currentTarget.style.removeProperty("--tilt-x");
  event.currentTarget.style.removeProperty("--tilt-y");
}
