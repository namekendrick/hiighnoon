import { useMutation } from "@workspace/react-query";
import { toast } from "@workspace/ui/components/sonner";

import {
  createAccount,
  deleteAccount,
  updateAccount,
} from "@/features/account/server";

export const useCreateAccount = () => {
  return useMutation({
    mutationFn: async (values) => {
      const response = await createAccount(values);

      if (response.status !== 200) throw new Error(response.message);

      return response.data;
    },
    onSuccess: () => {
      toast.success("Account created");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};

export const useUpdateAccount = () => {
  return useMutation({
    mutationFn: async ({ accountId, values }) => {
      const response = await updateAccount(accountId, values);

      if (response.status !== 200) throw new Error(response.message);

      return response;
    },
    onSuccess: () => {
      toast.success("Changes saved");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};

export const useDeleteAccount = () => {
  return useMutation({
    mutationFn: async (accountId) => {
      const response = await deleteAccount(accountId);

      if (response.status !== 200) throw new Error(response.message);

      return response.data;
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
