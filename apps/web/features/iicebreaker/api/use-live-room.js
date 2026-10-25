import { useRef, useState } from "react";

import { useQueryClient } from "@workspace/react-query";
import { useLiveChannel } from "@workspace/realtime/browser";

import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import { announcementsBetween } from "@/features/iicebreaker/lib/room-announcements";
import {
  roomAfterEvent,
  roomChannel,
} from "@/features/iicebreaker/lib/room-events";
import { roomStage } from "@/features/iicebreaker/lib/room-stage";
import { issueRoomToken } from "@/features/iicebreaker/server/issue-room-token";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {{ id: number, text: string }} Announcement
 */

// A live region reads out each line as it's added, so it only needs the last
// few.
const ANNOUNCEMENTS_KEPT = 5;

/**
 * Keeps the room's query in step with the room's channel while live updates
 * are on and the viewer is in the open room, and gives what to announce of
 * other players joining and answering, and who has the room open.
 *
 * @param {ViewedRoom} room As the viewer sees it now.
 * @param {string | null} viewerId
 * @param {boolean} isLive Whether live updates are on.
 * @returns {{ announcements: Announcement[], presentIds: string[] }}
 *   `presentIds` is empty while the viewer isn't following the room.
 */
export const useLiveRoom = (room, viewerId, isLive) => {
  const queryClient = useQueryClient();
  const [announcements, setAnnouncements] = useState(
    /** @type {Announcement[]} */ ([]),
  );
  const nextAnnouncementId = useRef(0);
  const queryKey = roomQueryKey(room.code);

  const readAgain = () => queryClient.invalidateQueries({ queryKey });

  const presentIds = useLiveChannel({
    channel: isLive && roomStage(room) === "in" ? roomChannel(room.id) : null,
    requestToken: () => tokenFor(room.code),
    onEvent: (event) => {
      /** @type {ViewedRoom | undefined} */
      const before = queryClient.getQueryData(queryKey);
      if (!before) return;

      const after = roomAfterEvent(before, viewerId, event);
      queryClient.setQueryData(queryKey, after);

      const news = announcementsBetween(before, after).map((text) => ({
        id: nextAnnouncementId.current++,
        text,
      }));
      if (news.length > 0)
        setAnnouncements((current) =>
          [...current, ...news].slice(-ANNOUNCEMENTS_KEPT),
        );

      // A read or a write in flight can reply with the room as it was before
      // this event, and the viewer's own answer, saved in another tab, comes
      // only with a read.
      const isViewersAnswer =
        event.name === "answered" && event.data?.playerId === viewerId;
      if (
        isViewersAnswer ||
        queryClient.isFetching({ queryKey }) > 0 ||
        queryClient.isMutating() > 0
      )
        readAgain();
    },
    onResync: readAgain,
  });

  return { announcements, presentIds };
};

/**
 * The viewer's token for the room's channel, or `null` when it's refused.
 * Only a failure is worth asking again for, so only a failure throws.
 *
 * @param {string} code
 * @returns {Promise<import("@workspace/realtime/server").Token | null>}
 */
async function tokenFor(code) {
  const response = await issueRoomToken(code);

  if (response.status === 200) return response.data.token;
  if (response.status === 500) throw new Error(response.message);
  return null;
}
