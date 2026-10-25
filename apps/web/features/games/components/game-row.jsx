"use client";

import { useState } from "react";

import { cn } from "@workspace/ui/lib/utils";

import { GameCard } from "@/features/games/components/game-card";
import { statusFor } from "@/features/games/lib/status";

/**
 * On phones the cards stack full width, whatever the layout. The card under
 * the pointer or keyboard focus is active until the pointer or focus leaves
 * the row, so crossing the gap between two cards keeps the first one active.
 *
 * @param {{
 *   layout: import("@/features/games/lib/layout").Layout,
 *   games: import("@/features/games/lib/registry").Game[],
 *   growth: number,
 *   cardStatuses: Record<string, import("@/features/games/lib/status").CardStatus>,
 * }} props `games` are the row's, and the active card takes `growth` shares
 *   of it. `cardStatuses` maps a game's slug to the card status it gives.
 */
export function GameRow({ layout, games, growth, cardStatuses }) {
  const [activeSlug, setActiveSlug] = useState(
    /** @type {string | null} */ (null),
  );

  return (
    <div
      data-layout={layout}
      onPointerLeave={() => setActiveSlug(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setActiveSlug(null);
        }
      }}
      className={cn(
        "flex gap-[22px] px-[28px] pt-[8px] pb-[30px] max-md:flex-col max-md:gap-[16px] max-md:px-[14px] max-md:pt-[4px] max-md:pb-[24px]",
        layout === "featured" ? "md:h-[58svh]" : "min-h-[430px] flex-1",
      )}
    >
      {games.map((game) => (
        <GameCard
          key={game.slug}
          game={game}
          status={statusFor(game, cardStatuses[game.slug])}
          growth={growth}
          active={activeSlug === game.slug}
          steppedBack={activeSlug !== null && activeSlug !== game.slug}
          onActivate={() => setActiveSlug(game.slug)}
        />
      ))}
    </div>
  );
}
