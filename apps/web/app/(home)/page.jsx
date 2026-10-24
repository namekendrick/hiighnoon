import { Landing } from "@/features/games/components/landing";
import { GAMES } from "@/features/games/lib/registry";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export default async function LandingPage() {
  const player = await getCurrentPlayer();

  return <Landing games={GAMES} player={player} />;
}
