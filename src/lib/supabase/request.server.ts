import { createServerClient } from "@supabase/ssr";
import { getCookies, setCookie, setResponseHeader } from "@tanstack/react-start/server";

import { supabaseConfig } from "@/lib/env";

/**
 * A new client for every request: a shared one would leak one teacher's session to another.
 * Identity on the server is `await client.auth.getClaims()`, never `getSession().user`.
 */
export function createRequestClient() {
  if (!supabaseConfig) return null;
  return createServerClient(supabaseConfig.url, supabaseConfig.key, {
    db: { schema: "savod" },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (list, headers) => {
        for (const c of list) setCookie(c.name, c.value, c.options);
        for (const [k, v] of Object.entries(headers ?? {})) {
          setResponseHeader(k as "Cache-Control", v as string);
        }
      },
    },
  });
}
