/** The real client behind the auth screens. Call only in the browser. */
import type { AuthClient } from "./logic";
import { createSupabaseStore } from "@/lib/store.supabase";
import { getSupabase } from "@/lib/supabase/browser";

export function getAuth() {
  const client = getSupabase();
  if (!client) return null;
  return {
    auth: client.auth satisfies AuthClient,
    /** A new account has no profile yet; an existing name is left alone. */
    saveName: async (fullName: string) => {
      const store = createSupabaseStore(client);
      const profile = await store.getProfile();
      if (!profile.fullName) await store.saveProfile({ ...profile, fullName });
    },
  };
}
