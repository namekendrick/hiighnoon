import { useRouter } from "next/navigation";

import { useMutation, useQueryClient } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { iicebreakerRoute } from "@/constants/routes";
import { roomQueryKey } from "@/features/iicebreaker/api/use-room";
import { leaveRoom } from "@/features/iicebreaker/server/leave-room";

/**
 * Leaves the room with `code` and goes to today's question, keeping the room
 * the reply carries so its page joins on arrival again if the player comes
 * back. A refused leave says why, such as that the room has closed, and reads
 * the room again so the page catches up.
 *
 * @param {string} code
 */
export const useLeaveRoom = (code) => {
  const router = useRouter();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await leaveRoom(code);

      if (response.status !== 200) throw new Error(response.message);

      return response.data.room;
    },
    onSuccess: (room) => {
      queryClient.setQueryData(roomQueryKey(code), room);
      // Replaced, so going back doesn't open the room and join it again.
      router.replace(iicebreakerRoute);
    },
    onError: (error) => {
      toast.error(error.message);
      queryClient.invalidateQueries({ queryKey: roomQueryKey(code) });
    },
  });
};
