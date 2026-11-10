import { useRouter } from "next/navigation";

import { useMutation, useQueryClient } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { puzzleQueryKey } from "@/features/piicasso/api/use-puzzle";
import { NEW_PUZZLE } from "@/features/piicasso/lib/guess-refusal";
import { guessLetter } from "@/features/piicasso/server/guess";

/**
 * Guesses a letter in the puzzle with `puzzleId`, whose reply replaces the
 * puzzle as the player sees it. A refused or failed guess says why, and one
 * refused because there's a new puzzle loads it.
 *
 * @param {string} puzzleId
 */
export const useGuess = (puzzleId) => {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async (/** @type {string} */ letter) => {
      const response = await guessLetter(puzzleId, letter);

      if (response.status !== 200)
        throw new Error(response.message, { cause: response });

      return response.data.puzzle;
    },
    onSuccess: (puzzle) => {
      queryClient.setQueryData(puzzleQueryKey(puzzleId), puzzle);
    },
    onError: (error) => {
      // An error without a reply is the request's own, such as a lost
      // connection, whose message isn't for players.
      toast.error(error.cause ? error.message : "Something went wrong.");
      if (error.cause?.status === NEW_PUZZLE.status) router.refresh();
    },
  });
};
