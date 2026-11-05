import { useState } from "react";

import { revealAnnouncementsBetween } from "@/features/iicebreaker/lib/room-announcements";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 */

/**
 * Announces each step of the reveal the viewer follows, whether the step
 * reaches the screen with an event or with a read, as after a reconnect.
 *
 * @param {ViewedRoom} room As the viewer sees it now.
 * @param {boolean} isFollowing Whether the viewer follows the reveal, as a
 *   player other than its host.
 * @param {(texts: string[]) => void} announce
 */
export function useRevealAnnouncements(room, isFollowing, announce) {
  const [seen, setSeen] = useState({ room, isFollowing });

  if (room !== seen.room || isFollowing !== seen.isFollowing) {
    setSeen({ room, isFollowing });
    // Following stops as the reveal ends, so the end is announced to a player
    // who was following until then.
    if (seen.isFollowing) announce(revealAnnouncementsBetween(seen.room, room));
  }
}
