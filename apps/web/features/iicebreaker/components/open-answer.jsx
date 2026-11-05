"use client";

import { useState } from "react";

import { Button } from "@workspace/ui/components/button";

import {
  AnswerAuthor,
  AnswerPanel,
} from "@/features/iicebreaker/components/answer-panel";
import { HiddenMark } from "@/features/iicebreaker/components/hidden-mark";
import { HideAnswerButton } from "@/features/iicebreaker/components/hide-answer-button";
import { usePanelFocus } from "@/features/iicebreaker/components/use-panel-focus";
import { useTypewriter } from "@/features/iicebreaker/components/use-typewriter";
import { answerLabel } from "@/features/iicebreaker/lib/answer-label";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer} RoomPlayer
 */

/**
 * An answer the viewer opened from the room's list of players. It types out
 * from the moment it mounts, so each answer opened needs a mount of its own.
 *
 * @param {object} props
 * @param {string} props.code The room's code.
 * @param {RoomPlayer & { answer: string }} props.player Its author.
 * @param {number} props.index The author's place in the room's order, from 0.
 * @param {boolean} props.viewerIsCreator Whether the viewer is the room's
 *   creator, holding a place in it.
 * @param {string} props.closeLabel
 * @param {() => void} props.onClose
 */
export function OpenAnswer({
  code,
  player,
  index,
  viewerIsCreator,
  closeLabel,
  onClose,
}) {
  const panel = usePanelFocus();
  const [openedAt] = useState(() => performance.now());
  const typed = useTypewriter(player.answer, openedAt);
  const label = answerLabel(player, { startsSentence: true });

  return (
    <AnswerPanel
      ref={panel}
      tabIndex={-1}
      label={player.isHidden ? `${label}, hidden` : label}
      text={player.answer}
      typed={typed}
    >
      <AnswerAuthor player={player} index={index} />
      {player.isHidden && (
        <HiddenMark className="self-center">
          {viewerIsCreator ? "Hidden" : "Hidden by the room's creator"}
        </HiddenMark>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        {viewerIsCreator && <HideAnswerButton code={code} player={player} />}
        <Button type="button" variant="outline" onClick={onClose}>
          {closeLabel}
        </Button>
      </div>
    </AnswerPanel>
  );
}
