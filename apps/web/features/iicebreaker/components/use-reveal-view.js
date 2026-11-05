import { useEffect, useRef, useState } from "react";

import { useMoveReveal } from "@/features/iicebreaker/api/use-move-reveal";
import { useRevealAnnouncements } from "@/features/iicebreaker/components/use-reveal-announcements";
import { useTakenOverBy } from "@/features/iicebreaker/components/use-taken-over-by";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/room-presence").PresentPlayer} PresentPlayer
 * @typedef {import("@/features/iicebreaker/lib/reveal").Reveal} Reveal
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealMove} RevealMove
 */

/**
 * @typedef {object} RevealView
 * @property {Reveal | null} reveal The room's reveal, while live updates are
 *   on.
 * @property {boolean} isHost Whether the viewer hosts it.
 * @property {boolean} isUp Whether the viewer is on the running reveal, as its
 *   host or following it.
 * @property {string | null} takerName The display name of the player who took
 *   it over from the viewer, while they host it and it runs.
 * @property {PresentPlayer | undefined} invitingHost The host inviting the
 *   viewer to follow, while they're here.
 * @property {import("react").RefObject<HTMLButtonElement | null>} entry For
 *   the way back onto the reveal, which takes focus when the viewer leaves it.
 * @property {() => void} goOn
 * @property {() => void} stepAway Takes the viewer back to where they were,
 *   while the reveal keeps running.
 * @property {(move: RevealMove, options?: { onSuccess?: () => void }) => void} moveOn
 *   Makes `move` from the version on the viewer's screen.
 */

/**
 * The reveal as the viewer's page shows it. Being on it lives in the page, so
 * a reload leaves the player off it, and so does its ending, so that the next
 * reveal doesn't take over their screen.
 *
 * @param {ViewedRoom} room As the viewer sees it.
 * @param {object} options
 * @param {string | null} options.viewerId
 * @param {boolean} options.isLive Whether live updates are on.
 * @param {PresentPlayer[]} options.players The room's players, marked here.
 * @param {(texts: string[]) => void} options.announce
 * @returns {RevealView}
 */
export function useRevealView(room, { viewerId, isLive, players, announce }) {
  // Live updates are what let the host's reveal reach other screens, so
  // without them the room offers none.
  const reveal = isLive ? room.reveal : null;
  const isHost = reveal !== null && reveal.hostId === viewerId;
  const { mutate } = useMoveReveal(room.code);

  const [isOn, setIsOn] = useState(false);
  const isUp = isOn && reveal?.isRunning === true;
  if (isOn && !isUp) setIsOn(false);

  useRevealAnnouncements(room, isUp && !isHost, announce);
  const taker = useTakenOverBy(room);

  const entry = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const wasUp = useRef(false);
  useEffect(() => {
    // Stepping away from the reveal, or ending it, takes away the control
    // that had focus, so focus goes to the way back into it: the host's entry,
    // or a follower's invitation.
    if (wasUp.current && !isUp && document.activeElement === document.body)
      entry.current?.focus();
    wasUp.current = isUp;
  }, [isUp]);

  return {
    reveal,
    isHost,
    isUp,
    takerName: reveal && taker ? taker.displayName : null,
    // A host who closes the room's tab is no longer here, and takes the
    // invitation with them.
    invitingHost:
      reveal?.isRunning && !isHost && !isUp
        ? players.find(({ id, isHere }) => id === reveal.hostId && isHere)
        : undefined,
    entry,
    goOn: () => setIsOn(true),
    stepAway: () => setIsOn(false),
    moveOn: (move, options = {}) =>
      mutate({ move, version: reveal.version }, options),
  };
}
