import { useState } from "react";

import { useGuess } from "@/features/piicasso/api/use-guess";
import { describeGuess } from "@/features/piicasso/lib/announcements";

/**
 * An answered guess clears the pick and announces what the player learned. A
 * refused or failed one keeps the letter picked, to try again.
 *
 * @param {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} puzzle
 *   As the player sees it.
 * @param {(texts: string[]) => void} announce
 * @returns {{ picked: string | null, pick: (letter: string | null) => void, guess: () => void, isGuessing: boolean }}
 *   `pick(null)` clears the pick.
 */
export function useGuessing(puzzle, announce) {
  const [picked, setPicked] = useState(/** @type {string | null} */ (null));
  const { mutate, isPending } = useGuess(puzzle.id);

  const guess = () => {
    if (!picked || isPending) return;

    mutate(picked, {
      onSuccess: (after) => {
        setPicked(null);
        announce([describeGuess(after, picked)]);
      },
    });
  };

  return { picked, pick: setPicked, guess, isGuessing: isPending };
}
