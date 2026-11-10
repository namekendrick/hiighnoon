import { APP_NAME } from "@workspace/config";
import { hasAnyProgress } from "@workspace/database/queries/piicasso";

import { TodaysPuzzle } from "@/features/piicasso/components/todays-puzzle";
import { PIICASSO } from "@/features/piicasso/lib/game";
import { getTodaysPuzzleForPlayer } from "@/features/piicasso/server/todays-puzzle";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export const metadata = {
  title: `${PIICASSO.name} — Today's puzzle · ${APP_NAME}`,
};

export default async function TodaysPuzzlePage() {
  const player = await getCurrentPlayer();
  const [puzzle, hasEverGuessed] = await Promise.all([
    getTodaysPuzzleForPlayer(player),
    hasAnyProgress(player?.id ?? null),
  ]);

  return <TodaysPuzzle puzzle={puzzle} hasEverGuessed={hasEverGuessed} />;
}
