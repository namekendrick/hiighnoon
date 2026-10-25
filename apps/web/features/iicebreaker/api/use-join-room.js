import { useMutation, useQueryClient } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import { joinRoom } from "@/features/iicebreaker/server/join-room";
import { useDisplayNamePrompt } from "@/features/players/components/display-name-prompt";
import { isDisplayNameRefusal } from "@/features/players/lib/action-refusal";

/**
 * Joins the room with `code`, succeeding with `null` when the player dismisses
 * the display name prompt. A refused join reads the room again, so the page
 * shows why, such as that it's full.
 *
 * @param {string} code
 */
export const useJoinRoom = (code) => {
  const queryClient = useQueryClient();
  const { runWithDisplayName } = useDisplayNamePrompt();

  return useMutation({
    mutationFn: async () => {
      const response = await runWithDisplayName(() => joinRoom(code));

      if (isDisplayNameRefusal(response)) return null;
      if (response.status !== 200) throw new Error(response.message);

      return response.data.room;
    },
    onSuccess: (room) => {
      if (room) queryClient.setQueryData(roomQueryKey(code), room);
    },
    onError: (error) => {
      toast.error(error.message);
      queryClient.invalidateQueries({ queryKey: roomQueryKey(code) });
    },
  });
};
