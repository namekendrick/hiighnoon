import { APP_NAME } from "@workspace/config";
import { findPlayerRooms } from "@workspace/database/queries/iicebreaker";

import { TodaysQuestion } from "@/features/iicebreaker/components/todays-question";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";
import { listedRooms } from "@/features/iicebreaker/lib/your-rooms";
import { getTodaysQuestion } from "@/features/iicebreaker/server/todays-question";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export const metadata = {
  title: `${IICEBREAKER.name} — Today's question · ${APP_NAME}`,
};

export default async function TodaysQuestionPage() {
  const player = await getCurrentPlayer();
  const playerId = player?.id ?? null;
  const moment = new Date();
  const [{ question }, playerRooms] = await Promise.all([
    getTodaysQuestion(player, moment),
    findPlayerRooms(playerId, moment),
  ]);

  return (
    <TodaysQuestion
      question={question}
      rooms={listedRooms(playerRooms, playerId, question, moment)}
    />
  );
}
