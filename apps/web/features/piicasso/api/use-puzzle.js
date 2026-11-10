import { skipToken, useQuery } from "@workspace/react-query";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} ViewedPuzzle
 */

/**
 * @param {string} puzzleId
 */
export const puzzleQueryKey = (puzzleId) => ["piicasso", "puzzle", puzzleId];

/**
 * The puzzle as the current player sees it: as the page rendered it, until a
 * guess's reply replaces it. It never reads the puzzle itself, and it's
 * dropped as soon as the page stops showing it, so the page's next render,
 * which reads the player's progress afresh, starts it again.
 *
 * @param {ViewedPuzzle} renderedPuzzle As the page rendered it.
 * @returns {ViewedPuzzle}
 */
export const usePuzzle = (renderedPuzzle) => {
  const { data } = useQuery({
    queryKey: puzzleQueryKey(renderedPuzzle.id),
    queryFn: skipToken,
    initialData: renderedPuzzle,
    gcTime: 0,
  });

  return data;
};
