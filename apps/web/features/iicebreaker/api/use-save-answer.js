import { useMutation, useQueryClient } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import { saveAnswer } from "@/features/iicebreaker/server/save-answer";
import { useDisplayNamePrompt } from "@/features/players/components/display-name-prompt";
import { isDisplayNameRefusal } from "@/features/players/lib/action-refusal";

/**
 * Saves the viewer's answer to the room with `code`, succeeding with `null`
 * when the player dismisses the display name prompt. A refused save reads the
 * room again, so the page catches up, as with a room that has closed.
 *
 * @param {string} code
 */
export const useSaveAnswer = (code) => {
  const queryClient = useQueryClient();
  const { runWithDisplayName } = useDisplayNamePrompt();

  return useMutation({
    mutationFn: async (values) => {
      const response = await runWithDisplayName(() => saveAnswer(code, values));

      if (isDisplayNameRefusal(response)) return null;
      if (response.status !== 200) throw new Error(response.message);

      return response.data.room;
    },
    onSuccess: (room) => {
      if (!room) return;
      queryClient.setQueryData(roomQueryKey(code), room);
      toast.success("Answer saved");
    },
    onError: (error) => {
      toast.error(error.message);
      queryClient.invalidateQueries({ queryKey: roomQueryKey(code) });
    },
  });
};
