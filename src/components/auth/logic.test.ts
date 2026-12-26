import { describe, expect, it, vi } from "vitest";

import {
  confirmLink,
  emailError,
  logIn,
  passwordError,
  requestReset,
  safeNext,
  setPassword,
  signUp,
  type AuthClient,
} from "./logic";

const ok = { data: { session: null, user: null }, error: null };
const fail = (code: string, status?: number) => ({ data: null, error: { code, status } });

/** Every method succeeds unless the test says otherwise. */
function fake(overrides: Record<string, unknown> = {}) {
  return {
    signUp: vi.fn(async () => ok),
    signInWithPassword: vi.fn(async () => ok),
    resetPasswordForEmail: vi.fn(async () => ok),
    verifyOtp: vi.fn(async () => ok),
    updateUser: vi.fn(async () => ok),
    ...overrides,
  } as unknown as AuthClient;
}
const answering = (method: keyof AuthClient, answer: unknown) =>
  fake({ [method]: vi.fn(async () => answer) });

const input = { fullName: " Dilnoza Karimova ", email: " a@mail.uz ", password: "12345678" };

describe("safeNext", () => {
  it("keeps paths inside /app", () => {
    for (const path of ["/app", "/app/", "/app?class=1", "/app/students/7"]) {
      expect(safeNext(path)).toBe(path);
    }
  });

  it("replaces everything else with /app", () => {
    for (const path of [
      undefined,
      "",
      "/",
      "/demo",
      "/apple",
      "//evil.uz/app",
      "https://evil.uz/app",
      "javascript:alert(1)",
      "/app/../demo",
      "/app/%2e%2e/demo",
      "/app/..\\..\\evil.uz",
    ]) {
      expect(safeNext(path)).toBe("/app");
    }
  });
});

describe("validation", () => {
  it("wants a full address and eight characters", () => {
    expect(emailError("ism@mail")).toBe("bad-email");
    expect(emailError(" ism@mail.uz ")).toBeUndefined();
    expect(passwordError("1234567")).toBe("short-password");
    expect(passwordError("12345678")).toBeUndefined();
  });
});

describe("signUp", () => {
  it("saves the name when a session comes back at once", async () => {
    const auth = answering("signUp", { data: { session: { id: 1 } }, error: null });
    const save = vi.fn(async () => {});
    expect(await signUp(auth, input, save)).toEqual({ status: "signed-in" });
    expect(save).toHaveBeenCalledWith("Dilnoza Karimova");
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "a@mail.uz",
      password: "12345678",
      options: { data: { full_name: "Dilnoza Karimova" } },
    });
  });

  it("still signs in when saving the name fails", async () => {
    const auth = answering("signUp", { data: { session: {} }, error: null });
    const save = vi.fn(async () => Promise.reject(new Error("offline")));
    expect(await signUp(auth, input, save)).toEqual({ status: "signed-in" });
  });

  it("asks to check the email when there is no session", async () => {
    const save = vi.fn(async () => {});
    expect(await signUp(fake(), input, save)).toEqual({ status: "check-email" });
    expect(save).not.toHaveBeenCalled();
  });

  it("does not say that an address is taken", async () => {
    for (const code of ["user_already_exists", "email_exists"]) {
      const auth = answering("signUp", fail(code, 422));
      expect(await signUp(auth, input, vi.fn())).toEqual({ status: "check-email" });
    }
  });

  it("maps failures", async () => {
    const result = async (code: string, status?: number) =>
      signUp(answering("signUp", fail(code, status)), input, vi.fn());
    expect(await result("over_request_rate_limit", 429)).toMatchObject({ error: "too-many" });
    expect(await result("weak_password", 422)).toMatchObject({ error: "weak-password" });
    expect(await result("", 0)).toMatchObject({ error: "failed" });
  });
});

describe("logIn", () => {
  const result = (code: string, status?: number) =>
    logIn(answering("signInWithPassword", fail(code, status)), "a@mail.uz", "12345678");

  it("maps answers to the design's copy", async () => {
    expect(await logIn(fake(), "a@mail.uz", "12345678")).toBeNull();
    expect(await result("invalid_credentials", 400)).toBe("wrong-login");
    expect(await result("user_not_found", 400)).toBe("wrong-login");
    expect(await result("user_banned", 400)).toBe("wrong-login");
    expect(await result("email_not_confirmed", 400)).toBe("not-confirmed");
    expect(await result("over_request_rate_limit", 429)).toBe("too-many");
    expect(await result("", 0)).toBe("failed");
    expect(await result("unexpected_failure", 500)).toBe("failed");
  });

  it("survives a thrown error", async () => {
    const auth = fake({ signInWithPassword: vi.fn(async () => Promise.reject(new TypeError())) });
    expect(await logIn(auth, "a@mail.uz", "12345678")).toBe("failed");
  });
});

describe("requestReset", () => {
  const result = (code: string, status?: number) =>
    requestReset(answering("resetPasswordForEmail", fail(code, status)), "a@mail.uz");

  it("answers the same whether or not the account exists", async () => {
    expect(await requestReset(fake(), "a@mail.uz")).toBeNull();
    expect(await result("user_not_found", 404)).toBeNull();
    expect(await result("over_email_send_rate_limit", 429)).toBeNull();
    expect(await result("unexpected_failure", 500)).toBeNull();
  });

  it("reports what is the same for every address", async () => {
    expect(await result("over_request_rate_limit", 429)).toBe("too-many");
    expect(await result("", 0)).toBe("failed");
  });
});

describe("confirmLink", () => {
  const user = { data: { user: { user_metadata: { full_name: "Dilnoza" } } }, error: null };

  it("verifies the token and saves the name after sign-up only", async () => {
    const auth = answering("verifyOtp", user);
    const save = vi.fn(async () => {});
    expect(await confirmLink(auth, "abc", "signup", save)).toBeNull();
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: "abc", type: "signup" });
    expect(save).toHaveBeenCalledWith("Dilnoza");

    save.mockClear();
    expect(await confirmLink(auth, "abc", "recovery", save)).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });

  it("calls a used or old link dead", async () => {
    const auth = answering("verifyOtp", fail("otp_expired", 403));
    expect(await confirmLink(auth, "abc", "recovery", vi.fn())).toBe("dead-link");
  });
});

describe("setPassword", () => {
  const result = (code: string, status?: number) =>
    setPassword(answering("updateUser", fail(code, status)), "12345678");

  it("maps answers", async () => {
    expect(await setPassword(fake(), "12345678")).toBeNull();
    expect(await result("same_password", 422)).toBe("same-password");
    expect(await result("session_not_found", 403)).toBe("dead-link");
    expect(await result("", 0)).toBe("failed");
  });
});
