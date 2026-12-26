/**
 * Everything the auth screens decide, apart from the screens: validation, the `next` rule and
 * what each Supabase answer means. The client is passed in, so tests use a fake one.
 * No answer may reveal whether an address is registered.
 */

export type AuthErrorKey =
  | "empty-name"
  | "bad-email"
  | "empty-password"
  | "short-password"
  | "weak-password"
  | "same-password"
  | "wrong-login"
  | "not-confirmed"
  | "too-many"
  | "dead-link"
  | "failed";

interface Answer<T> {
  data: T;
  error: unknown;
}

/** The part of `supabase.auth` these screens use. */
export interface AuthClient {
  signUp(input: {
    email: string;
    password: string;
    options: { data: { full_name: string } };
  }): Promise<Answer<{ session: unknown }>>;
  signInWithPassword(input: { email: string; password: string }): Promise<Answer<unknown>>;
  resetPasswordForEmail(email: string): Promise<Answer<unknown>>;
  verifyOtp(input: {
    token_hash: string;
    type: ConfirmType;
  }): Promise<Answer<{ user: { user_metadata?: Record<string, unknown> } | null }>>;
  updateUser(input: { password: string }): Promise<Answer<unknown>>;
}

export type ConfirmType = "signup" | "recovery";

export const MIN_PASSWORD = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Errors<F extends string> = Partial<Record<F, AuthErrorKey>>;

export const emailError = (email: string): AuthErrorKey | undefined =>
  EMAIL.test(email.trim()) ? undefined : "bad-email";

export const passwordError = (password: string): AuthErrorKey | undefined =>
  password.length >= MIN_PASSWORD ? undefined : "short-password";

/** Only paths inside /app; anything else, including another site, becomes /app. */
export function safeNext(next: unknown): string {
  const inside = /^\/app(\/|\?|#|$)/;
  if (typeof next !== "string" || !inside.test(next)) return "/app";
  // Resolve "..", "%2e%2e" and backslashes the way the browser will, then look again.
  const url = new URL(next, "http://local.invalid");
  const path = url.pathname + url.search + url.hash;
  return url.host === "local.invalid" && inside.test(path) ? path : "/app";
}

interface Details {
  code: string;
  /** 0 or undefined: no answer from the server. */
  status: number | undefined;
}

function details(error: unknown): Details {
  const e = (error ?? {}) as { code?: unknown; status?: unknown };
  return {
    code: typeof e.code === "string" ? e.code : "",
    status: typeof e.status === "number" ? e.status : undefined,
  };
}

/** Never reached the server, or a gateway in front of it failed. */
const unreachable = ({ status }: Details) => !status || (status >= 502 && status <= 504);

const tooMany = ({ code, status }: Details) =>
  status === 429 || code === "over_request_rate_limit" || code === "over_email_send_rate_limit";

/** Runs a client call; a thrown error is the same as a returned one. */
async function call<T>(request: () => Promise<Answer<T>>): Promise<Answer<T | null>> {
  try {
    return await request();
  } catch (error) {
    return { data: null, error };
  }
}

export async function logIn(
  auth: AuthClient,
  email: string,
  password: string,
): Promise<AuthErrorKey | null> {
  const { error } = await call(() => auth.signInWithPassword({ email: email.trim(), password }));
  if (!error) return null;
  const d = details(error);
  if (tooMany(d)) return "too-many";
  if (d.code === "email_not_confirmed") return "not-confirmed";
  if (unreachable(d) || d.status! >= 500) return "failed";
  return "wrong-login";
}

export type SignUpResult =
  /** Email confirmation is off: the teacher is already signed in. */
  | { status: "signed-in" }
  /** Email confirmation is on, or the address is taken; the two must look alike. */
  | { status: "check-email" }
  | { status: "error"; error: AuthErrorKey };

export async function signUp(
  auth: AuthClient,
  input: { fullName: string; email: string; password: string },
  saveName: (fullName: string) => Promise<unknown>,
): Promise<SignUpResult> {
  const fullName = input.fullName.trim();
  const { data, error } = await call(() =>
    auth.signUp({
      email: input.email.trim(),
      password: input.password,
      // Kept on the account so that /confirm can save the name after the email round trip.
      options: { data: { full_name: fullName } },
    }),
  );
  if (error) {
    const d = details(error);
    if (d.code === "user_already_exists" || d.code === "email_exists") {
      return { status: "check-email" };
    }
    if (tooMany(d)) return { status: "error", error: "too-many" };
    if (d.code === "weak_password") return { status: "error", error: "weak-password" };
    if (d.code === "email_address_invalid") return { status: "error", error: "bad-email" };
    return { status: "error", error: "failed" };
  }
  if (!data?.session) return { status: "check-email" };
  // The account exists either way; the name can also be typed in settings.
  await saveName(fullName).catch(() => {});
  return { status: "signed-in" };
}

/** null means "show the same message as always", whether or not the account exists. */
export async function requestReset(auth: AuthClient, email: string): Promise<AuthErrorKey | null> {
  const { error } = await call(() => auth.resetPasswordForEmail(email.trim()));
  if (!error) return null;
  const d = details(error);
  if (unreachable(d)) return "failed";
  // The per-address email limit only applies to addresses that exist, so it is not reported.
  if (d.code === "over_email_send_rate_limit") return null;
  if (tooMany(d)) return "too-many";
  return null;
}

export async function confirmLink(
  auth: AuthClient,
  tokenHash: string,
  type: ConfirmType,
  saveName: (fullName: string) => Promise<unknown>,
): Promise<AuthErrorKey | null> {
  const { data, error } = await call(() => auth.verifyOtp({ token_hash: tokenHash, type }));
  if (error) {
    const d = details(error);
    if (tooMany(d)) return "too-many";
    if (unreachable(d) || d.status! >= 500) return "failed";
    return "dead-link";
  }
  const fullName = data?.user?.user_metadata?.full_name;
  if (type === "signup" && typeof fullName === "string" && fullName) {
    await saveName(fullName).catch(() => {});
  }
  return null;
}

export async function setPassword(
  auth: AuthClient,
  password: string,
): Promise<AuthErrorKey | null> {
  const { error } = await call(() => auth.updateUser({ password }));
  if (!error) return null;
  const d = details(error);
  if (d.code === "same_password") return "same-password";
  if (d.code === "weak_password") return "weak-password";
  if (tooMany(d)) return "too-many";
  if (
    d.status === 401 ||
    d.status === 403 ||
    d.code === "session_not_found" ||
    (error as Error).name === "AuthSessionMissingError"
  ) {
    return "dead-link";
  }
  return "failed";
}
