import { cache } from "react";

import { QueryClient } from "@tanstack/react-query";

/**
 * Request-scoped QueryClient for React Server Components. `cache` ties one
 * instance to the current server request so prefetched data can be dehydrated
 * into a `HydrationBoundary` without leaking across requests. Never share this
 * with the browser client in `query-client.js`.
 */
export const getServerQueryClient = cache(
  () =>
    new QueryClient({
      defaultOptions: { queries: { staleTime: 60 * 1000 } },
    }),
);
