import { hasEnded } from "@/features/piicasso/lib/guessing";

/**
 * A player's progress on one puzzle, as the merge reads it. `isSolved` is
 * `null` while the puzzle is under way.
 *
 * @typedef {{ puzzleId: string, isSolved: boolean | null }} PuzzleProgress
 */

/**
 * What merging a guest into a registered player does to piicasso's progress,
 * as lists of puzzle ids.
 *
 * @typedef {object} MergePlan
 * @property {string[]} deletePlayerProgress Puzzles where only the guest's
 *   progress has ended. The registered player's gives way to it.
 * @property {string[]} deleteGuestProgress Puzzles where the registered
 *   player's progress stays. The guest's is dropped.
 * @property {string[]} moveGuestProgress Puzzles whose progress the
 *   registered player takes from the guest: those only the guest has played,
 *   and those in `deletePlayerProgress`.
 */

/**
 * Plans how a guest's progress moves to the registered player they sign in
 * as. Where both have progress on a puzzle, the registered player's stays,
 * unless only the guest's has ended, so a result never loses to unfinished
 * progress.
 *
 * @param {object} reads
 * @param {PuzzleProgress[]} reads.guestProgress
 * @param {PuzzleProgress[]} reads.playerProgress The registered player's
 *   progress, at least on the puzzles the guest has progress on.
 * @returns {MergePlan}
 */
export function planMerge({ guestProgress, playerProgress }) {
  const playerHasEndedOn = new Map(
    playerProgress.map((progress) => [progress.puzzleId, hasEnded(progress)]),
  );

  /** @type {MergePlan} */
  const plan = {
    deletePlayerProgress: [],
    deleteGuestProgress: [],
    moveGuestProgress: [],
  };
  for (const progress of guestProgress) {
    const { puzzleId } = progress;
    if (!playerHasEndedOn.has(puzzleId)) {
      plan.moveGuestProgress.push(puzzleId);
    } else if (hasEnded(progress) && !playerHasEndedOn.get(puzzleId)) {
      plan.deletePlayerProgress.push(puzzleId);
      plan.moveGuestProgress.push(puzzleId);
    } else {
      plan.deleteGuestProgress.push(puzzleId);
    }
  }
  return plan;
}
