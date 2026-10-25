import { SmallGameCard } from "@/features/games/components/small-game-card";
import { statusFor } from "@/features/games/lib/status";

/**
 * @param {{
 *   games: import("@/features/games/lib/registry").Game[],
 *   cardStatuses: Record<string, import("@/features/games/lib/status").CardStatus>,
 * }} props `cardStatuses` maps a game's slug to the card status it gives.
 */
export function MoreGames({ games, cardStatuses }) {
  return (
    <section className="px-[28px] pt-[10px] pb-[48px] max-md:px-[14px] max-md:pt-[8px] max-md:pb-[40px]">
      <h2 className="mb-[14px] text-[30px] leading-[1.1]">More games</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px] max-md:grid-cols-1 max-md:gap-[16px]">
        {games.map((game) => (
          <li key={game.slug}>
            <SmallGameCard
              game={game}
              status={statusFor(game, cardStatuses[game.slug])}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
