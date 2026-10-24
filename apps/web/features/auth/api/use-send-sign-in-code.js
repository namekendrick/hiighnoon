import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { sendSignInCode } from "@/features/auth/server/send-sign-in-code";

export const useSendSignInCode = () => {
  return useMutation({
    mutationFn: async (values) => {
      const response = await sendSignInCode(values);

      if (response.status !== 200) throw new Error(response.message);

      return response.data;
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
