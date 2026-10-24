import { useRouter } from "next/navigation";

import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { saveDisplayName } from "@/features/players/server/save-display-name";

export const useSaveDisplayName = () => {
  const router = useRouter();

  return useMutation({
    mutationFn: async (values) => {
      const response = await saveDisplayName(values);

      if (response.status !== 200) throw new Error(response.message);

      return response.data;
    },
    onSuccess: () => {
      toast.success("Display name saved");
      // The save's own re-render reads the session from the request's old
      // cookie, so the page shows the new name only after a fresh request.
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
