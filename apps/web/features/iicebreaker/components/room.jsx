"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { Button, buttonVariants } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { useCurrentMinute } from "@workspace/ui/hooks/use-current-minute";

import { useJoinRoom } from "@/features/iicebreaker/api/use-join-room";
import { useLiveRoom } from "@/features/iicebreaker/api/use-live-room";
import { useRoom } from "@/features/iicebreaker/api/use-room";
import {
  AnswerBox,
  SavedAnswer,
} from "@/features/iicebreaker/components/answer-box";
import { Headline } from "@/features/iicebreaker/components/headline";
import { InviteButton } from "@/features/iicebreaker/components/invite-button";
import { PlayersPanel } from "@/features/iicebreaker/components/players-panel";
import { RoomDay } from "@/features/iicebreaker/components/room-day";
import { StartRoomButton } from "@/features/iicebreaker/components/start-room-button";
import { TopBar } from "@/features/iicebreaker/components/top-bar";
import { playersWithPresence } from "@/features/iicebreaker/lib/room-presence";
import { roomStage } from "@/features/iicebreaker/lib/room-stage";
import { wayBack } from "@/features/iicebreaker/lib/your-rooms";

/**
 * @param {object} props
 * @param {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} props.room
 *   The room as the page rendered it.
 * @param {import("@workspace/database/queries/iicebreaker").PlayerRooms} props.playerRooms
 *   The viewer's open rooms, as the page read them.
 * @param {Date} props.renderedAt
 * @param {string | null} props.viewerId The viewing player's id, or `null` for
 *   nobody.
 * @param {string} props.viewerDate `YYYY-MM-DD`, the viewer's local date when
 *   the page rendered.
 * @param {boolean} props.isLive Whether live updates are on.
 */
export function Room({
  room: renderedRoom,
  playerRooms,
  renderedAt,
  viewerId,
  viewerDate,
  isLive,
}) {
  const room = useRoom(renderedRoom);
  const stage = roomStage(room);
  const { announcements, presentIds } = useLiveRoom(room, viewerId, isLive);
  const { mutate: join, isPending: isJoining } = useJoinRoom(room.code);

  // The page's moment until the browser's clock is read, so the first render
  // matches the server's, and then the browser's, which leaves out the
  // viewer's rooms that have closed since, as a reload would. Rooms close on
  // the minute, so a clock to the minute is exact.
  const now = useCurrentMinute(stage === "closed" || stage === "full");
  const back = wayBack(playerRooms, room.code, now ?? renderedAt);

  // Joins on arrival only. After that, a player who isn't in the room joins
  // with the button.
  const hasArrived = useRef(false);
  useEffect(() => {
    if (hasArrived.current) return;
    hasArrived.current = true;
    if (stage === "joinable") join();
  }, [stage, join]);

  return (
    <>
      <TopBar>{room.isOpen && <InviteButton code={room.code} />}</TopBar>
      <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-6 px-4 pt-4 pb-16 md:px-[28px] md:pt-10 lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-10">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-3">
            {stage === "closed" && (
              <RoomDay date={room.date} viewerDate={viewerDate} />
            )}
            <Headline>{room.question}</Headline>
          </div>
          {stage === "closed" && (
            <Notice
              action={
                back ? (
                  <WayBackLink {...back} />
                ) : (
                  <StartRoomButton>
                    Answer today&apos;s question
                  </StartRoomButton>
                )
              }
            >
              This room has closed.
            </Notice>
          )}
          {stage === "full" && (
            <Notice
              action={back ? <WayBackLink {...back} /> : <StartRoomButton />}
            >
              This room is full.
            </Notice>
          )}
          {stage === "joinable" && (
            <Button
              type="button"
              className="self-start"
              onClick={() => join()}
              disabled={isJoining}
            >
              Join this room
            </Button>
          )}
          {stage === "in" && (
            <AnswerBox code={room.code} savedAnswer={room.viewerAnswer} />
          )}
          {stage === "closed" && room.viewerAnswer !== null && (
            <SavedAnswer answer={room.viewerAnswer} />
          )}
        </div>
        <PlayersPanel
          code={room.code}
          isOpen={room.isOpen}
          players={playersWithPresence(room.players, presentIds)}
          className="lg:self-start"
        />
        <div aria-live="polite" className="sr-only">
          {announcements.map(({ id, text }) => (
            <p key={id}>{text}</p>
          ))}
          {renderedRoom.isOpen && !room.isOpen && <p>This room has closed.</p>}
        </div>
      </main>
    </>
  );
}

/**
 * Why the viewer can't answer here, and what they can do instead.
 *
 * @param {{ children: import("react").ReactNode, action: import("react").ReactNode }} props
 */
function Notice({ children, action }) {
  return (
    <Card className="items-start gap-4 px-5 py-5 md:px-6">
      <p className="font-650 text-lg">{children}</p>
      {action}
    </Card>
  );
}

/**
 * @param {import("@/features/iicebreaker/lib/your-rooms").WayBack} props
 */
function WayBackLink({ label, href }) {
  return (
    <Link href={href} className={buttonVariants()}>
      {label}
    </Link>
  );
}
