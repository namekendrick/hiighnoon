import { QueryClient, isServer, notifyManager } from "@tanstack/react-query";

notifyManager.setScheduler((cb) => cb());

/**
 * Kept at module level rather than in the provider's state, because React
 * discards the state of a tree that suspends before it first mounts.
 *
 * @type {QueryClient | undefined}
 */
let browserQueryClient;

const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        gcTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  });

/**
 * A new client for each server render, so data cached for one request never
 * renders into another request's page, and a single client in the browser.
 *
 * @returns {QueryClient}
 */
export const getQueryClient = () => {
  if (isServer) return makeQueryClient();

  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
};
