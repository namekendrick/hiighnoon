import { GameRow } from "@/features/games/components/game-row";
import { Hero } from "@/features/games/components/hero";
import { LandingSky } from "@/features/games/components/landing-sky";
import { MoreGames } from "@/features/games/components/more-games";
import { TopBar } from "@/features/games/components/top-bar";
import { layoutFor } from "@/features/games/lib/layout";

/**
 * @param {{
 *   games: import("@/features/games/lib/registry").Game[],
 *   player: import("@/features/players/lib/player-from-session").Player | null,
 *   cardStatuses: Record<string, import("@/features/games/lib/status").CardStatus>,
 * }} props `cardStatuses` maps a game's slug to the card status it gives.
 */
export function Landing({ games, player, cardStatuses }) {
  const { layout, row, grid, growth } = layoutFor(games);

  return (
    <LandingSky className="flex flex-col">
      <TopBar player={player} />
      <main className="flex flex-1 flex-col">
        <Hero games={games} />
        <GameRow
          layout={layout}
          games={row}
          growth={growth}
          cardStatuses={cardStatuses}
        />
        {grid.length > 0 && (
          <MoreGames games={grid} cardStatuses={cardStatuses} />
        )}
      </main>
    </LandingSky>
  );
}
