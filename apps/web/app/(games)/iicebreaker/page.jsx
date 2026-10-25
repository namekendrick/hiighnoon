import { APP_NAME } from "@workspace/config";

import { TodaysQuestion } from "@/features/iicebreaker/components/todays-question";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";
import { getTodaysQuestion } from "@/features/iicebreaker/server/todays-question";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export const metadata = {
  title: `${IICEBREAKER.name} — Today's question · ${APP_NAME}`,
};

export default async function TodaysQuestionPage() {
  const { question } = await getTodaysQuestion(await getCurrentPlayer());

  return <TodaysQuestion question={question} />;
}
