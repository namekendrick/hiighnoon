import { Card } from "@workspace/ui/components/card";
import { Eyebrow } from "@workspace/ui/components/eyebrow";

import { Headline } from "@/features/iicebreaker/components/headline";
import { StartRoomButton } from "@/features/iicebreaker/components/start-room-button";
import { TopBar } from "@/features/iicebreaker/components/top-bar";
import { YourRooms } from "@/features/iicebreaker/components/your-rooms";

/**
 * @param {object} props
 * @param {import("@workspace/database/queries/iicebreaker").Question | null} props.question
 * @param {import("@/features/iicebreaker/lib/your-rooms").ListedRoom[]} props.rooms
 */
export function TodaysQuestion({ question, rooms }) {
  const hasRooms = rooms.length > 0;

  return (
    <>
      <TopBar />
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-4 pt-4 pb-16 text-center">
        {question ? (
          <>
            <Eyebrow as="p" className="glass-pill px-[14px] py-[7px]">
              Today&apos;s question
            </Eyebrow>
            <Headline>{question.text}</Headline>
          </>
        ) : (
          <Headline>There&apos;s no question today.</Headline>
        )}
        {(question || hasRooms) && (
          <Card className="w-full max-w-md items-center gap-5 px-6 py-6">
            {hasRooms ? (
              <YourRooms rooms={rooms} />
            ) : (
              <p className="text-muted-foreground text-pretty">
                Start a room and share its link. Everyone answers in their own
                time, and anyone in the room can pick a player to read their
                answer.
              </p>
            )}
            {question && (
              <StartRoomButton>
                {hasRooms ? "Start another room" : "Start a room"}
              </StartRoomButton>
            )}
          </Card>
        )}
      </main>
    </>
  );
}
