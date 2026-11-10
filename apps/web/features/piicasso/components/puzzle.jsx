"use client";

import { useCallback, useState } from "react";

import { useAnnouncements } from "@workspace/ui/hooks/use-announcements";

import { usePuzzle } from "@/features/piicasso/api/use-puzzle";
import { FinishPanel } from "@/features/piicasso/components/finish-panel";
import { Keyboard } from "@/features/piicasso/components/keyboard";
import { Paintings } from "@/features/piicasso/components/paintings";
import { PhraseTiles } from "@/features/piicasso/components/phrase-tiles";
import { Strikes } from "@/features/piicasso/components/strikes";
import { useGuessing } from "@/features/piicasso/components/use-guessing";
import { usePhysicalKeyboard } from "@/features/piicasso/components/use-physical-keyboard";
import { useReveal } from "@/features/piicasso/components/use-reveal";

/**
 * The paintings' bounce on a solve waits for the last tile the final guess
 * fills to turn, and the finish panel, which opens over them, waits for the
 * bounce as well.
 *
 * @param {{ puzzle: import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle }} props
 *   As the page rendered it.
 */
export function Puzzle({ puzzle: renderedPuzzle }) {
  const puzzle = usePuzzle(renderedPuzzle);
  const { announcements, announce } = useAnnouncements();
  const { picked, pick, guess, isGuessing } = useGuessing(puzzle, announce);
  usePhysicalKeyboard(puzzle, { picked, pick, guess, isGuessing });
  const { reveal, isRevealing, onTurned } = useReveal(puzzle);
  const [hasBounced, setHasBounced] = useState(false);
  const onBounced = useCallback(() => setHasBounced(true), []);

  // Only a solve made here, never one reloaded.
  const isBouncing =
    Boolean(puzzle.result?.isSolved) && reveal !== null && !isRevealing;
  const hasEndingPlayed =
    Boolean(puzzle.result) && !isRevealing && (!isBouncing || hasBounced);

  return (
    <>
      <Paintings
        paintings={puzzle.paintings}
        isBouncing={isBouncing}
        onBounced={onBounced}
      />
      <PhraseTiles words={puzzle.words} reveal={reveal} onTurned={onTurned} />
      <Strikes strikes={puzzle.strikes} />
      {hasEndingPlayed ? (
        <FinishPanel puzzle={puzzle} announce={announce} />
      ) : (
        <Keyboard
          guesses={puzzle.guesses}
          picked={picked}
          // An ended puzzle's keys wait for the finish panel to take their
          // place.
          isGuessing={isGuessing || !puzzle.isUnderWay}
          onPick={pick}
          onGuess={guess}
        />
      )}
      <div aria-live="polite" className="sr-only">
        {announcements.map(({ id, text }) => (
          <p key={id}>{text}</p>
        ))}
      </div>
    </>
  );
}
