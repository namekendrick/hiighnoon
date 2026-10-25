import { Landing } from "@/features/games/components/landing";
import { GAMES } from "@/features/games/lib/registry";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";
import { getCardStatus } from "@/features/iicebreaker/server/card-status";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export default async function LandingPage() {
  const player = await getCurrentPlayer();
  const cardStatuses = { [IICEBREAKER.slug]: await getCardStatus(player) };

  return <Landing games={GAMES} player={player} cardStatuses={cardStatuses} />;
}
