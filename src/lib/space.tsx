/* eslint-disable react-refresh/only-export-components -- the provider and its hooks are one unit */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { Store } from "./store";
import { createDemoStore } from "./store.demo";
import { createSupabaseStore } from "./store.supabase";
import { getSupabase } from "./supabase/browser";
import type { Space } from "./types";

// One per page load, so the sample class keeps changes until a reload.
let demoStore: Store | undefined;

function createStore(space: Space): Store {
  if (space === "demo") return (demoStore ??= createDemoStore());
  const client = getSupabase();
  // The route guard sends an unconfigured /app to /login before anything renders.
  if (!client) throw new Error("Supabase is not configured");
  return createSupabaseStore(client);
}

const Context = createContext<{ space: Space; store: Store } | null>(null);

export function SpaceProvider({ space, children }: { space: Space; children: ReactNode }) {
  const value = useMemo(() => ({ space, store: createStore(space) }), [space]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

function useSpaceContext() {
  const value = useContext(Context);
  if (!value) throw new Error("SpaceProvider is missing");
  return value;
}

export const useSpace = (): Space => useSpaceContext().space;
export const useStore = (): Store => useSpaceContext().store;
