import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { changePassword } from "@/features/auth/server/change-password";

export const useChangePassword = () => {
  return useMutation({
    mutationFn: async (values) => {
      const response = await changePassword(values);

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
