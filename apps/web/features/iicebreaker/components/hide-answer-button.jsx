"use client";

import { Eye, EyeOff } from "lucide-react";

import { Button } from "@workspace/ui/components/button";

import { useHideAnswer } from "@/features/iicebreaker/api/use-hide-answer";
import { answerLabel } from "@/features/iicebreaker/lib/answer-label";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * The room creator's "Hide" on an answer, or "Unhide" once it's hidden. It
 * asks nothing first, since unhiding undoes a hide.
 *
 * @param {object} props
 * @param {string} props.code The room's code.
 * @param {RoomPlayer} props.player The answer's author.
 */
export function HideAnswerButton({ code, player }) {
  const { mutate, isPending } = useHideAnswer(code);

  return (
    <Button
      type="button"
      variant="outline"
      aria-label={`${player.isHidden ? "Unhide" : "Hide"} ${answerLabel(player)}`}
      onClick={() => {
        // Disabling the button while a change is in flight would take focus
        // off it, so a click then is ignored instead.
        if (!isPending)
          mutate({ authorId: player.id, isHidden: !player.isHidden });
      }}
    >
      {player.isHidden ? (
        <Eye aria-hidden="true" />
      ) : (
        <EyeOff aria-hidden="true" />
      )}
      {player.isHidden ? "Unhide" : "Hide"}
    </Button>
  );
}
