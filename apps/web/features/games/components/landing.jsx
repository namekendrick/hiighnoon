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
 * }} props
 */
export function Landing({ games, player }) {
  const { layout, row, grid, growth } = layoutFor(games);

  return (
    <LandingSky className="flex flex-col">
      <TopBar player={player} />
      <main className="flex flex-1 flex-col">
        <Hero games={games} />
        <GameRow layout={layout} games={row} growth={growth} />
        {grid.length > 0 && <MoreGames games={grid} />}
      </main>
    </LandingSky>
  );
}
