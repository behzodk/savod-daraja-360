import { AuthApiError, AuthRetryableFetchError } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { createExpiryHandler, mustLogIn, usableSession, userIdOf } from "./session";

const offline = new AuthRetryableFetchError("fetch failed", 0);
const refused = new AuthApiError("bad refresh token", 400, "refresh_token_not_found");
const expired = new AuthApiError("expired", 403, "bad_jwt");

function fakeAuth({
  session = {} as unknown,
  user = null as unknown,
  refresh = null as unknown,
} = {}) {
  return {
    getSession: vi.fn(async () => ({ data: { session }, error: null })),
    getUser: vi.fn(async () => ({ error: user })),
    refreshSession: vi.fn(async () => ({ error: refresh })),
    signOut: vi.fn(async () => ({})),
  };
}

function setup(auth: ReturnType<typeof fakeAuth>) {
  const refetch = vi.fn();
  const toLogin = vi.fn();
  let time = 0;
  const handler = createExpiryHandler({ auth: () => auth, refetch, toLogin, now: () => time });
  return { handler, refetch, toLogin, later: (ms: number) => (time += ms) };
}

describe("mustLogIn", () => {
  const none = { data: { session: null } };
  it("keeps an offline teacher whose token expired", () => {
    expect(mustLogIn({ ...none, error: offline })).toBe(false);
  });
  it("asks for a login without a session", () => {
    expect(mustLogIn({ ...none, error: null })).toBe(true);
    expect(mustLogIn({ ...none, error: refused })).toBe(true);
    expect(mustLogIn(undefined)).toBe(true);
    expect(mustLogIn({ data: { session: {} }, error: null })).toBe(false);
  });
});

describe("a 401 while the browser thinks the token is valid", () => {
  it("renews once for many failed reads, then reads again", async () => {
    const auth = fakeAuth();
    const { handler, refetch, toLogin } = setup(auth);
    await Promise.all([handler.readFailed(false), handler.readFailed(false)]);
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(refetch).toHaveBeenCalled();
    expect(toLogin).not.toHaveBeenCalled();
  });

  it("signs out locally when the new token is refused too", async () => {
    const auth = fakeAuth();
    const { handler, toLogin, later } = setup(auth);
    await handler.readFailed(false);
    later(1000);
    await handler.readFailed(false);
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(toLogin).toHaveBeenCalled();
  });

  it("renews again an hour later", async () => {
    const auth = fakeAuth();
    const { handler, later } = setup(auth);
    await handler.readFailed(false);
    later(3_600_000);
    await handler.readFailed(false);
    expect(auth.refreshSession).toHaveBeenCalledTimes(2);
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it("does not sign anyone out when the server cannot be reached", async () => {
    const auth = fakeAuth({ refresh: offline });
    const { handler, toLogin } = setup(auth);
    await handler.readFailed(false);
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(toLogin).not.toHaveBeenCalled();
  });

  it("never leaves the page for a failed save or a failed re-read", async () => {
    const auth = fakeAuth({ refresh: refused });
    const { handler, toLogin } = setup(auth);
    await handler.writeFailed();
    await handler.readFailed(true);
    expect(toLogin).not.toHaveBeenCalled();
    await handler.readFailed(false);
    expect(toLogin).toHaveBeenCalledTimes(1);
  });
});

describe("usableSession", () => {
  it("is false, after signing out, for a session the server will not renew", async () => {
    const auth = fakeAuth({ user: expired, refresh: refused });
    expect(await usableSession(auth)).toBe(false);
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });
  it("is true when renewed, valid or offline", async () => {
    expect(await usableSession(fakeAuth({ user: expired }))).toBe(true);
    expect(await usableSession(fakeAuth())).toBe(true);
    expect(await usableSession(fakeAuth({ user: offline }))).toBe(true);
    expect(await usableSession(fakeAuth({ session: null }))).toBe(false);
  });
});

describe("userIdOf", () => {
  it("remembers the teacher while offline and forgets them once logged out", () => {
    const none = { data: { session: null } };
    expect(userIdOf({ data: { session: { user: { id: "a" } } }, error: null })).toBe("a");
    expect(userIdOf({ ...none, error: offline })).toBe("a");
    expect(userIdOf({ ...none, error: null })).toBeUndefined();
    expect(userIdOf({ ...none, error: offline })).toBeUndefined();
  });
});
