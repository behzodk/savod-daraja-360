/** What happens when the sign-in stops being accepted. The auth client is passed in for tests. */
import { isAuthRetryableFetchError } from "@supabase/supabase-js";

export interface SessionAuth {
  getSession(): Promise<{ data: { session: unknown }; error: unknown }>;
  getUser(): Promise<{ error: unknown }>;
  refreshSession(): Promise<{ error: unknown }>;
  signOut(options: { scope: "local" }): Promise<unknown>;
}

/**
 * Offline with an expired token, `getSession` answers with no session and a retryable error:
 * the teacher is still logged in and must not be sent to /login.
 */
export const mustLogIn = (
  result: { data: { session: unknown }; error: unknown } | undefined,
): boolean => !result?.data.session && !(result?.error && isAuthRetryableFetchError(result.error));

let lastUserId: string | undefined;

/**
 * Whose session this is. Offline with an expired token the session is hidden although the
 * teacher is still logged in, so the last known id answers. Signing out reloads the page,
 * which forgets it.
 */
export function userIdOf(
  result: { data: { session: { user: { id: string } } | null }; error: unknown } | undefined,
): string | undefined {
  if (result?.data.session) lastUserId = result.data.session.user.id;
  else if (mustLogIn(result)) lastUserId = undefined;
  return lastUserId;
}

export type Renewal = "renewed" | "unreachable" | "signed-out";

/** A new token, or, when the server refuses one, forget the old session on this device. */
export async function renewSession(auth: SessionAuth): Promise<Renewal> {
  const { error } = await auth.refreshSession();
  if (!error) return "renewed";
  if (isAuthRetryableFetchError(error)) return "unreachable";
  await auth.signOut({ scope: "local" });
  return "signed-out";
}

/**
 * For the sign-in pages: a stored session the server refuses (a slow device clock makes an
 * expired token look valid) must not send the teacher back into the product, round and round.
 */
export async function usableSession(auth: SessionAuth): Promise<boolean> {
  const { data } = await auth.getSession();
  if (!data.session) return false;
  const { error } = await auth.getUser();
  const status = (error as { status?: number } | null)?.status;
  if (status !== 401 && status !== 403) return true;
  return (await renewSession(auth)) !== "signed-out";
}

/** A 401 this soon after a new token means a new token does not help. */
const RENEWAL_WINDOW_MS = 60_000;

export function createExpiryHandler({
  auth,
  refetch,
  toLogin,
  now = Date.now,
}: {
  auth: () => SessionAuth | undefined;
  refetch: () => void;
  toLogin: () => void;
  now?: () => number;
}) {
  let renewedAt = -Infinity;
  let pending: Promise<Renewal> | null = null;
  const justRenewed = () => now() - renewedAt < RENEWAL_WINDOW_MS;

  // Many requests fail at once; they share one renewal.
  const renew = (client: SessionAuth) =>
    (pending ??= renewSession(client)
      .then((result) => {
        if (result === "renewed") renewedAt = now();
        return result;
      })
      .finally(() => {
        pending = null;
      }));

  return {
    /** `hasData`: the screen already shows something, which must not be thrown away. */
    async readFailed(hasData: boolean): Promise<void> {
      const client = auth();
      let result: Renewal = "signed-out";
      if (client && justRenewed()) await client.signOut({ scope: "local" });
      else if (client) result = await renew(client);
      if (result === "renewed") refetch();
      else if (result === "signed-out" && !hasData) toLogin();
    },
    /** A failed save keeps the page as it is; a new token lets "Save" work the next time. */
    async writeFailed(): Promise<void> {
      const client = auth();
      if (client && !justRenewed()) await renew(client);
    },
  };
}
