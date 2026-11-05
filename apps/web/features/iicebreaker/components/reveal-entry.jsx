import { useId } from "react";

import { Button } from "@workspace/ui/components/button";

import { takeOverNotice } from "@/features/iicebreaker/lib/room-announcements";

/**
 * @typedef {import("@/features/iicebreaker/lib/reveal").Reveal} Reveal
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealMove} RevealMove
 */

/**
 * The viewer's way into the reveal, which waits for an answer to show before
 * a reveal can start.
 *
 * @param {object} props
 * @param {Reveal} props.reveal
 * @param {boolean} props.isHost Whether the viewer hosts the reveal.
 * @param {string | null} props.takerName The display name of the player who
 *   took the reveal over from the viewer, while they host it.
 * @param {(move: RevealMove) => void} props.onMove Makes the move, then puts
 *   the viewer on the reveal.
 * @param {() => void} props.onBack Puts the host back on the reveal.
 * @param {import("react").Ref<HTMLButtonElement>} [props.ref]
 */
export function RevealEntry({
  reveal,
  isHost,
  takerName,
  onMove,
  onBack,
  ref,
}) {
  const noteId = useId();
  const hasNothingToShow = !reveal.isRunning && reveal.answersLeft === 0;
  const note = hasNothingToShow
    ? "No answers to show yet"
    : takerName && takeOverNotice(takerName);
  const { label, onClick } = entryOf(reveal, isHost, onMove, onBack);

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button
        ref={ref}
        type="button"
        disabled={hasNothingToShow}
        aria-describedby={note ? noteId : undefined}
        onClick={onClick}
      >
        {label}
      </Button>
      {note && (
        <p id={noteId} className="text-muted-foreground text-sm">
          {note}
        </p>
      )}
    </div>
  );
}

/**
 * @param {Reveal} reveal
 * @param {boolean} isHost
 * @param {(move: RevealMove) => void} onMove
 * @param {() => void} onBack
 * @returns {{ label: string, onClick: () => void }}
 */
function entryOf(reveal, isHost, onMove, onBack) {
  if (isHost && reveal.isRunning)
    return { label: "Back to the reveal", onClick: onBack };
  if (isHost)
    return { label: "Start a reveal", onClick: () => onMove("start-reveal") };
  if (reveal.isRunning)
    return {
      label: "Take over the reveal",
      onClick: () => onMove("take-over"),
    };
  return { label: "Host a reveal", onClick: () => onMove("host-reveal") };
}
