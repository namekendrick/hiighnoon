import Link from "next/link";

import { GameLogotype } from "@workspace/ui/components/game-logotype";
import { cn } from "@workspace/ui/lib/utils";

import {
  StatusChips,
  useCardDescription,
} from "@/features/games/components/card-description";
import { GamePreview } from "@/features/games/components/game-preview";

/**
 * A game's card in the "More games" grid: one link to the game in its accent,
 * with its preview held still. It shows the kind rather than the tagline, but
 * like the large cards it's read out as the game's name and described by its
 * kind, tagline and status.
 *
 * @param {{
 *   game: import("@/features/games/lib/registry").Game,
 *   status: import("@/features/games/lib/status").CardStatus,
 * }} props `status.chips` holds up to three chips, in order, on one row.
 */
export function SmallGameCard({ game, status }) {
  const { describedBy, kindId, taglineId, chips } = useCardDescription(
    status.chips,
  );

  return (
    <Link
      href={status.href}
      data-game={game.slug}
      aria-label={game.name}
      aria-describedby={describedBy}
      className="bg-game text-game-ink rounded-game-sm shadow-game focus-visible:focus-band duration-game ease-spring @container relative block h-[210px] overflow-hidden transition-[translate,rotate] motion-safe:hover:-translate-y-[6px] motion-safe:hover:-rotate-[1.5deg] motion-safe:focus-visible:-translate-y-[6px] motion-safe:focus-visible:-rotate-[1.5deg] max-md:h-[460px]"
    >
      {/* Isolated, so no part of a scene can rise above this card's text. */}
      <GamePreview
        game={game}
        still
        className="absolute inset-x-0 top-0 bottom-[38%] isolate"
      />
      <div className="from-game-shade absolute inset-x-0 bottom-0 flex flex-col items-start bg-linear-to-t from-[calc(100%-24px)] to-transparent px-[20px] pt-[24px] pb-[16px] max-md:from-[calc(100%-120px)] max-md:pt-[120px]">
        <GameLogotype
          slug={game.slug}
          name={game.name}
          className="block text-[44px] leading-[0.95] whitespace-nowrap"
        />
        <span id={kindId} className="font-650 mt-[2px] text-[13px]">
          {game.kind}
        </span>
        <span id={taglineId} hidden>
          {game.tagline}
        </span>
        {/* One chip tall, with or without chips, so the logotypes across the
            grid line up. */}
        <div className="mt-[8px] flex h-[38px] items-center gap-[6px]">
          <StatusChips
            chips={chips}
            chipClassName={(index) => cn(index > 0 && "@max-[380px]:hidden")}
          />
        </div>
      </div>
    </Link>
  );
}
