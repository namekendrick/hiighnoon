import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { saveProfileSettings } from "@/features/auth/server/save-profile-settings";

export const useSaveProfileSettings = () => {
  return useMutation({
    mutationFn: async (values) => {
      const response = await saveProfileSettings(values);

      if (response.status !== 200 && response.status !== 201)
        throw new Error(response.message);

      return response.data;
    },
    onSuccess: () => {
      toast.success("Changes saved");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
