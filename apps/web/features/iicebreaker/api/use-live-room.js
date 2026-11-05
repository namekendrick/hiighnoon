import { useQueryClient } from "@workspace/react-query";
import { useLiveChannel } from "@workspace/realtime/browser";

import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import { announcementsBetween } from "@/features/iicebreaker/lib/room-announcements";
import {
  needsReadAgain,
  roomAfterEvent,
  roomChannel,
} from "@/features/iicebreaker/lib/room-events";
import { roomStage } from "@/features/iicebreaker/lib/room-stage";
import { issueRoomToken } from "@/features/iicebreaker/server/issue-room-token";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 */

/**
 * Keeps the room's query in step with the room's channel while live updates
 * are on and the viewer is in the open room, and announces other players
 * joining and answering, and the room's creator hiding or unhiding the
 * viewer's answer.
 *
 * @param {ViewedRoom} room As the viewer sees it now.
 * @param {string | null} viewerId
 * @param {boolean} isLive Whether live updates are on.
 * @param {(texts: string[]) => void} announce
 * @returns {string[]} The ids of the players who have the room open, or none
 *   while the viewer isn't following it.
 */
export const useLiveRoom = (room, viewerId, isLive, announce) => {
  const queryClient = useQueryClient();
  const queryKey = roomQueryKey(room.code);

  const readAgain = () => queryClient.invalidateQueries({ queryKey });

  return useLiveChannel({
    channel: isLive && roomStage(room) === "in" ? roomChannel(room.id) : null,
    requestToken: () => tokenFor(room.code),
    onEvent: (event) => {
      /** @type {ViewedRoom | undefined} */
      const before = queryClient.getQueryData(queryKey);
      if (!before) return;

      const after = roomAfterEvent(before, viewerId, event);
      queryClient.setQueryData(queryKey, after);
      announce(announcementsBetween(before, after));

      // A read or a write in flight can reply with the room as it was before
      // this event.
      if (
        needsReadAgain(after, event) ||
        queryClient.isFetching({ queryKey }) > 0 ||
        queryClient.isMutating() > 0
      )
        readAgain();
    },
    onResync: readAgain,
  });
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
