import { createBrowserClient } from "@supabase/ssr";

import { supabaseConfig } from "@/lib/env";

function create(config: { url: string; key: string }) {
  return createBrowserClient(config.url, config.key, { db: { schema: "savod" } });
}

let client: ReturnType<typeof create> | undefined;

/** The one browser client, or null without configuration. Call only in the browser. */
export function getSupabase() {
  if (!supabaseConfig) return null;
  return (client ??= create(supabaseConfig));
}
