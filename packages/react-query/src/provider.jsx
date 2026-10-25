"use client";

import { QueryClientProvider } from "@tanstack/react-query";

import { getQueryClient } from "./query-client";

export const QueryProvider = ({ children }) => {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};
