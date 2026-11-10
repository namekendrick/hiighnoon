import { useState } from "react";

import { revealOrder } from "@/features/piicasso/lib/reveal-order";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} ViewedPuzzle
 * @typedef {import("@/features/piicasso/lib/reveal-order").TilePosition} TilePosition
 */

/**
 * The tiles the latest guess's reply filled, which flip over in their reveal
 * order, and whether the last of them has yet to turn. The puzzle as the page
 * first shows it reveals nothing, so tiles found before the page loaded show
 * at once.
 *
 * @param {ViewedPuzzle} puzzle As the player sees it, which only a guess's
 *   reply changes.
 * @returns {{ reveal: TilePosition[] | null, isRevealing: boolean, onTurned: (reveal: TilePosition[]) => void }}
 *   `reveal` is `null` before any reply. `onTurned` takes a reveal once its
 *   last tile has turned.
 */
export function useReveal(puzzle) {
  const [shown, setShown] = useState(puzzle);
  const [reveal, setReveal] = useState(
    /** @type {TilePosition[] | null} */ (null),
  );
  const [turned, setTurned] = useState(
    /** @type {TilePosition[] | null} */ (null),
  );

  // Worked out as the reply renders, not in the guess's callback, whose
  // update can render after the reply has: the tiles the reply fills would
  // then show for a frame before they flip.
  if (puzzle !== shown) {
    setShown(puzzle);
    setReveal(revealOrder(shown, puzzle));
  }

  return { reveal, isRevealing: reveal !== turned, onTurned: setTurned };
}
