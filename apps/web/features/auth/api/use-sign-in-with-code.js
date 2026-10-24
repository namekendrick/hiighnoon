import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import { signInWithCode } from "@/features/auth/server/sign-in-with-code";

export const useSignInWithCode = () => {
  return useMutation({
    mutationFn: async (values) => {
      const response = await signInWithCode(values);

      if (response.status !== 200) throw new Error(response.message);

      return response.data;
    },
    onSuccess: ({ redirectTo }) => {
      // A full page load, so no page rendered for the guest is reused and the
      // time zone reporter runs for whoever is now signed in.
      window.location.assign(redirectTo);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
