import { useMutation, useQueryClient } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import { moveReveal } from "@/features/iicebreaker/server/move-reveal";

/**
 * @typedef {import("@/features/iicebreaker/lib/reveal").RevealMove} RevealMove
 */

/**
 * Moves the reveal in the room with `code` on from the version on the
 * viewer's screen, and shows the room as it is afterwards, which a move from a
 * version that has passed leaves as it was. A refused move says why, such as
 * that someone else hosts, and reads the room again so the page catches up.
 *
 * @param {string} code
 */
export const useMoveReveal = (code) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      /** @type {{ move: RevealMove, version: number }} */ { move, version },
    ) => {
      const response = await moveReveal(code, move, version);

      if (response.status !== 200) throw new Error(response.message);

      return response.data.room;
    },
    onSuccess: (room) => {
      queryClient.setQueryData(roomQueryKey(code), room);
    },
    onError: (error) => {
      toast.error(error.message);
      queryClient.invalidateQueries({ queryKey: roomQueryKey(code) });
    },
  });
};
