import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { getGlobalStartContext } from "@tanstack/react-start";

import { createExpiryHandler } from "./lib/session";
import { StoreError } from "./lib/store";
import { getSupabase } from "./lib/supabase/browser";
import { routeTree } from "./routeTree.gen";

/** Only failures that may pass on their own; every write is idempotent. */
const retry = (failures: number, error: unknown) =>
  failures < 2 &&
  error instanceof StoreError &&
  (error.code === "offline" || error.code === "unknown");

export const getRouter = () => {
  const expiry = createExpiryHandler({
    auth: () => getSupabase()?.auth,
    refetch: () => void queryClient.invalidateQueries(),
    toLogin: () => {
      const { pathname, searchStr } = router.state.location;
      if (pathname === "/login") return;
      router.history.push(`/login?next=${encodeURIComponent(pathname + searchStr)}`);
    },
  });
  const signedOut = (error: unknown) =>
    error instanceof StoreError && error.code === "unauthenticated";

  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (signedOut(error)) void expiry.readFailed(query.state.data !== undefined);
      },
    }),
    // A failed save never leaves the page: what was typed is there.
    mutationCache: new MutationCache({
      onError: (error) => {
        if (signedOut(error)) void expiry.writeFailed();
      },
    }),
    defaultOptions: {
      // "always": being offline is an error we show, not an endless spinner.
      queries: { staleTime: 60_000, retry, networkMode: "always" },
      mutations: { retry, networkMode: "always" },
    },
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    ssr: { nonce: getGlobalStartContext()?.nonce },
  });

  return router;
};
