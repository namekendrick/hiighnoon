import { notFound } from "next/navigation";

import { APP_NAME } from "@workspace/config";
import { findRoomByCode } from "@workspace/database/queries/iicebreaker";
import { liveUpdatesAreOn } from "@workspace/realtime/server";

import { Room } from "@/features/iicebreaker/components/room";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";
import { readRoomCode } from "@/features/iicebreaker/lib/room-code";
import { roomForViewer } from "@/features/iicebreaker/lib/room-for-viewer";
import { localDateOf } from "@/features/players/lib/local-date";
import { getCurrentPlayer } from "@/features/players/server/current-player";

export const metadata = {
  title: `${IICEBREAKER.name} — Room · ${APP_NAME}`,
};

/**
 * @param {{ params: Promise<{ code: string }> }} props
 */
export default async function RoomPage({ params }) {
  // Read first, so a path that can't name a room costs no database read.
  const code = readRoomCode((await params).code);
  if (!code) notFound();

  const player = await getCurrentPlayer();
  const viewerId = player?.id ?? null;
  const room = await findRoomByCode(code, viewerId);
  if (!room) notFound();

  const moment = new Date();
  return (
    <Room
      room={roomForViewer(room, viewerId, moment)}
      viewerId={viewerId}
      viewerDate={localDateOf(player, moment)}
      isLive={liveUpdatesAreOn()}
    />
  );
}
