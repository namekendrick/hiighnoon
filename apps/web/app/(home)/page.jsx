import { Homepage } from "@/app/(home)/_components/homepage";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export default async function LandingPage() {
  const player = await getCurrentPlayer();

  return <Homepage player={player} />;
}
