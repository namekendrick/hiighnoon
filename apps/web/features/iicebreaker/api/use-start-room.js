import { useRouter } from "next/navigation";

import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { iicebreakerRoomRoute } from "@/constants/routes";
import { startRoom } from "@/features/iicebreaker/server/start-room";
import { useDisplayNamePrompt } from "@/features/players/components/display-name-prompt";
import { isDisplayNameRefusal } from "@/features/players/lib/action-refusal";

/**
 * Starts a room and goes to it, succeeding with its code, or with `null` when
 * the player dismisses the display name prompt.
 */
export const useStartRoom = () => {
  const router = useRouter();
  const { runWithDisplayName } = useDisplayNamePrompt();

  return useMutation({
    mutationFn: async () => {
      const response = await runWithDisplayName(() => startRoom());

      if (isDisplayNameRefusal(response)) return null;
      if (response.status !== 200) throw new Error(response.message);

      return response.data.code;
    },
    onSuccess: (code) => {
      if (code) router.push(iicebreakerRoomRoute(code));
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
