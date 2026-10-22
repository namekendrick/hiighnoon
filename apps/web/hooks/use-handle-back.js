"use client";

import { useRouter } from "next/navigation";

import { LANDING } from "@/constants/routes";

export const useHandleBack = () => {
  const router = useRouter();

  function handleBack() {
    router.push(LANDING);
    router.refresh();
  }

  return handleBack;
};
