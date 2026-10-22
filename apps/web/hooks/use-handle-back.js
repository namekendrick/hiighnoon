"use client";

import { useRouter } from "next/navigation";

import { accountRoute } from "@/constants/routes";

export const useHandleBack = ({ accountId }) => {
  const router = useRouter();

  function handleBack() {
    router.push(accountRoute(accountId));
    router.refresh();
  }

  return handleBack;
};
