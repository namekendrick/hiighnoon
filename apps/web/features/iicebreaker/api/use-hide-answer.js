import { useMutation, useQueryClient } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import {
  hideAnswer,
  unhideAnswer,
} from "@/features/iicebreaker/server/hide-answer";

/**
 * Hides or unhides an answer in the room with `code`, as the room's creator. A
 * refused change says why, such as that the answer has gone, and reads the
 * room again so the page catches up.
 *
 * @param {string} code
 */
export const useHideAnswer = (code) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      /** @type {{ authorId: string, isHidden: boolean }} */ {
        authorId,
        isHidden,
      },
    ) => {
      const response = isHidden
        ? await hideAnswer(code, authorId)
        : await unhideAnswer(code, authorId);

      if (response.status !== 200) throw new Error(response.message);

      return response.data.room;
    },
    onSuccess: (room, { isHidden }) => {
      queryClient.setQueryData(roomQueryKey(code), room);
      toast.success(isHidden ? "Answer hidden" : "Answer unhidden");
    },
    onError: (error) => {
      toast.error(error.message);
      queryClient.invalidateQueries({ queryKey: roomQueryKey(code) });
    },
  });
};
