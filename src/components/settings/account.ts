/** Signing out and deleting the account: what has to be forgotten, and in which order. */
import { getSupabase } from "@/lib/supabase/browser";

const DRAFT_PREFIX = "savod:draft:";
/** Set by a deliberate sign-out, so other tabs can tell it from an expired session. */
const SIGNED_OUT_KEY = "savod:signed-out";

export function clearDrafts(storage: Storage = window.localStorage): void {
  try {
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? "");
    for (const key of keys) if (key.startsWith(DRAFT_PREFIX)) storage.removeItem(key);
  } catch {
    // Storage may be blocked; then there are no drafts either.
  }
}

export function markSignOut(storage: Storage = window.localStorage, now = Date.now()): void {
  try {
    storage.setItem(SIGNED_OUT_KEY, String(now));
  } catch {
    // Only other tabs would have read it.
  }
}

export function signedOutOnPurpose(
  storage: Storage = window.localStorage,
  now = Date.now(),
): boolean {
  try {
    return now - Number(storage.getItem(SIGNED_OUT_KEY)) < 30_000;
  } catch {
    return false;
  }
}

export interface LeaveSteps {
  signOut: () => Promise<unknown>;
  clearDrafts: () => void;
  clearCache: () => void;
  /** A full page load, so nothing of the teacher stays in memory. */
  load: (url: string) => void;
  mark: () => void;
}

export async function leave(steps: LeaveSteps): Promise<void> {
  steps.mark();
  try {
    await steps.signOut();
  } catch {
    // The rest must happen even when the server cannot be told.
  }
  steps.clearDrafts();
  steps.clearCache();
  steps.load("/");
}

/** A failed deletion rejects and leaves everything as it was. */
export async function deleteThenLeave(
  deleteAccount: () => Promise<unknown>,
  steps: LeaveSteps,
): Promise<void> {
  await deleteAccount();
  await leave(steps);
}

export function browserSteps(clearCache: () => void, scope: "global" | "local"): LeaveSteps {
  return {
    signOut: async () => getSupabase()?.auth.signOut({ scope }),
    clearDrafts: () => clearDrafts(),
    clearCache,
    load: (url) => window.location.assign(url),
    mark: () => markSignOut(),
  };
}

export async function accountEmail(): Promise<string> {
  const session = await getSupabase()?.auth.getSession();
  return session?.data.session?.user.email ?? "";
}

export async function accountId(): Promise<string> {
  const session = await getSupabase()?.auth.getSession();
  return session?.data.session?.user.id ?? "";
}
