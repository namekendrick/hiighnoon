"use client";

import { useEffect, useId, useState } from "react";

import { Button } from "@workspace/ui/components/button";
import { Spinner } from "@workspace/ui/components/spinner";

import {
  AnswerAuthor,
  AnswerPanel,
  AnswerRegion,
} from "@/features/iicebreaker/components/answer-panel";
import { useNameDecode } from "@/features/iicebreaker/components/use-name-decode";
import { usePanelFocus } from "@/features/iicebreaker/components/use-panel-focus";
import { useTypewriter } from "@/features/iicebreaker/components/use-typewriter";
import { revealShowing } from "@/features/iicebreaker/lib/reveal";
import { takeOverNotice } from "@/features/iicebreaker/lib/room-announcements";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {import("@/features/iicebreaker/lib/reveal").Reveal} Reveal
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealMove} RevealMove
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealShowing} RevealShowing
 */

const LABEL = "The reveal";

/**
 * The reveal running in the room, under the question, as its host and the
 * players following it see it. While nobody hosts, every follower gets the
 * host's controls, and the first to move it on becomes its host.
 *
 * @param {object} props
 * @param {ViewedRoom & { reveal: Reveal }} props.room A room whose reveal is
 *   running.
 * @param {boolean} props.isHost Whether the viewer hosts it.
 * @param {string | null} props.takerName The display name of the player who
 *   took the reveal over from the viewer, while they host it.
 * @param {(move: RevealMove) => void} props.onMove
 * @param {() => void} props.onStepAway Takes the viewer back to where they
 *   were, while the reveal keeps running.
 */
export function RevealPanel({ room, isHost, takerName, onMove, onStepAway }) {
  const panel = usePanelFocus();
  const showing = /** @type {RevealShowing} */ (revealShowing(room));
  const author = showing.kind === "answer" ? showing.author : null;
  const { shownAt, revealedAt } = useRevealMoments(
    author?.id ?? null,
    author !== null && room.reveal.isAuthorRevealed,
  );
  const answer = author?.answer ?? "";
  const typed = useTypewriter(answer, shownAt);
  const decode = useNameDecode(author?.displayName ?? "", revealedAt);
  const isPlaying = typed !== answer || decode?.isPlaying === true;

  // A step can take away what had focus, as revealing the author takes
  // "Reveal who wrote it", or as showing no answer replaces the answer's panel
  // with a notice, and focus would fall to the page.
  useEffect(() => {
    if (document.activeElement === document.body)
      panel.current?.focus({ preventScroll: true });
  }, [panel, room.reveal.version, showing.kind]);

  const hasHostsControls = isHost || room.reveal.hostId === null;
  const controls = hasHostsControls ? (
    <RevealControls
      reveal={room.reveal}
      showing={showing}
      isPlaying={isPlaying}
      onMove={onMove}
      onStepAway={onStepAway}
    />
  ) : (
    <div className="flex flex-col items-center gap-3">
      {takerName && (
        <p className="text-muted-foreground text-center">
          {takeOverNotice(takerName)}
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button type="button" variant="outline" onClick={onStepAway}>
          Stop following
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => onMove("take-over")}
        >
          Take over
        </Button>
      </div>
    </div>
  );

  if (showing.kind === "waiting")
    return (
      <AnswerPanel ref={panel} tabIndex={-1} label={LABEL} text="" typed="">
        <Spinner className="text-muted-foreground size-6 self-center" />
        {controls}
      </AnswerPanel>
    );

  if (showing.kind !== "answer")
    return (
      <RevealNotice ref={panel} notice={noticeFor(showing, room.reveal)}>
        {controls}
      </RevealNotice>
    );

  return (
    <AnswerPanel
      ref={panel}
      tabIndex={-1}
      label={LABEL}
      text={answer}
      typed={typed}
    >
      {decode ? (
        <AnswerAuthor
          player={showing.author}
          index={showing.authorIndex}
          decode={decode}
        />
      ) : (
        <p className="font-650 text-muted-foreground text-center text-lg">
          Who wrote it?
        </p>
      )}
      {controls}
    </AnswerPanel>
  );
}

/**
 * @param {Exclude<RevealShowing, { kind: "answer" | "waiting" }>} showing
 * @param {Reveal} reveal
 * @returns {string}
 */
function noticeFor(showing, reveal) {
  if (showing.kind === "hidden") return "This answer has been hidden.";
  if (showing.kind === "gone") return "This answer's author has left the room.";
  if (reveal.answersLeft === 0) return "You've seen all the answers!";
  // Answers given, or unhidden, once every answer had been shown.
  return reveal.answersLeft === 1
    ? "There's another answer to show."
    : `There are ${reveal.answersLeft} more answers to show.`;
}

/**
 * The reveal while it shows no answer, saying why.
 *
 * @param {object} props
 * @param {string} props.notice
 * @param {import("react").ReactNode} props.children
 * @param {import("react").Ref<HTMLDivElement>} props.ref
 */
function RevealNotice({ notice, children, ref }) {
  const noticeId = useId();

  return (
    <AnswerRegion
      ref={ref}
      tabIndex={-1}
      label={LABEL}
      descriptionId={noticeId}
    >
      <p
        id={noticeId}
        className="font-iicebreaker text-center text-2xl font-semibold text-pretty md:text-3xl"
      >
        {notice}
      </p>
      {children}
    </AnswerRegion>
  );
}

/**
 * @param {object} props
 * @param {Reveal} props.reveal
 * @param {RevealShowing} props.showing
 * @param {boolean} props.isPlaying Whether the answer is still typing out, or
 *   its author's name decoding, which revealing and next wait for.
 * @param {(move: RevealMove) => void} props.onMove
 * @param {() => void} props.onStepAway
 */
function RevealControls({ reveal, showing, isPlaying, onMove, onStepAway }) {
  const canRevealAuthor = showing.kind === "answer" && !reveal.isAuthorRevealed;
  // Showing no answer, it has shown every one, unless more have come since.
  const canShowNext = showing.kind !== "none" || reveal.answersLeft > 0;
  const canStartOver = showing.kind === "none";
  // Marked rather than disabled while they wait, so that a host who pressed
  // next keeps their focus on it as the next answer types out.
  const heldWhilePlaying = {
    "aria-disabled": isPlaying,
    className: "aria-disabled:pointer-events-none aria-disabled:opacity-50",
  };
  const moveUnlessPlaying = (/** @type {RevealMove} */ move) => () => {
    if (!isPlaying) onMove(move);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap justify-center gap-3">
        {canRevealAuthor && (
          <Button
            type="button"
            {...heldWhilePlaying}
            onClick={moveUnlessPlaying("reveal-author")}
          >
            Reveal who wrote it
          </Button>
        )}
        {canShowNext && (
          <Button
            type="button"
            variant={canRevealAuthor ? "outline" : "default"}
            {...heldWhilePlaying}
            onClick={moveUnlessPlaying("next-answer")}
          >
            Next answer
          </Button>
        )}
        {canStartOver && (
          <Button
            type="button"
            variant={canShowNext ? "outline" : "default"}
            onClick={() => onMove("start-reveal")}
          >
            Start over
          </Button>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => onMove("end-reveal")}
        >
          End the reveal
        </Button>
        <Button type="button" variant="outline" onClick={onStepAway}>
          Back to your answer
        </Button>
      </div>
    </div>
  );
}

/**
 * When this screen began showing the answer by `authorId`, and when it saw
 * that answer's author revealed, on the clock of `performance.now()`. An
 * author revealed before then, as for a player who follows partway through,
 * was revealed at `-Infinity`, and one not revealed yet at `null`.
 *
 * @param {string | null} authorId The author of the answer the reveal shows,
 *   or `null` while it shows none.
 * @param {boolean} isAuthorRevealed
 * @returns {{ shownAt: number, revealedAt: number | null }}
 */
function useRevealMoments(authorId, isAuthorRevealed) {
  const [moments, setMoments] = useState(() => ({
    authorId,
    isAuthorRevealed,
    shownAt: performance.now(),
    revealedAt: isAuthorRevealed ? -Infinity : null,
  }));

  if (authorId !== moments.authorId)
    setMoments({
      authorId,
      isAuthorRevealed,
      shownAt: performance.now(),
      revealedAt: isAuthorRevealed ? -Infinity : null,
    });
  else if (isAuthorRevealed !== moments.isAuthorRevealed)
    setMoments({
      ...moments,
      isAuthorRevealed,
      revealedAt: isAuthorRevealed ? performance.now() : null,
    });

  return moments;
}
