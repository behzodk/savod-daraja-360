import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import {
  AuthShell,
  FailureNotice,
  SubmitButton,
  Switch,
  Unavailable,
} from "@/components/auth/AuthShell";
import { getAuth } from "@/components/auth/client";
import { useAuthForm } from "@/components/auth/form";
import { confirmLink } from "@/components/auth/logic";
import { pageTitle } from "@/components/auth/title";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/confirm")({
  validateSearch: z.object({
    token_hash: z.string().optional().catch(undefined),
    type: z.enum(["signup", "recovery"]).optional().catch(undefined),
  }),
  head: ({ match }) => pageTitle(match.context.lang, "Tasdiqlash", "Confirm"),
  component: ConfirmPage,
});

/**
 * Target of both emails. A button does the work, because mail scanners open links and would
 * use up the token.
 */
function ConfirmPage() {
  const t = useT();
  const router = useRouter();
  const { token_hash, type } = Route.useSearch();
  const [dead, setDead] = useState(false);
  const recovery = type === "recovery";

  const { form, failure, busy } = useAuthForm<never>(
    () => ({}),
    async () => {
      const client = getAuth();
      if (!client || !token_hash || !type) return "failed";
      const error = await confirmLink(client.auth, token_hash, type, client.saveName);
      if (error === "dead-link") setDead(true);
      else if (!error) router.history.replace(recovery ? "/reset-password" : "/app");
      return error;
    },
  );
  const broken = dead || !token_hash || !type;

  return (
    <AuthShell
      title={
        recovery
          ? t("Parolni tiklash", "Reset your password")
          : t("Elektron pochtani tasdiqlash", "Confirm your email")
      }
    >
      {broken ? (
        <div className="mt-4 flex flex-col gap-3">
          <FailureNotice error="dead-link" />
          {recovery ? (
            <Switch to="/forgot-password" answer={t("Parolni tiklash", "Reset your password")} />
          ) : (
            // An old sign-up link may also mean the account is already confirmed.
            <div className="flex flex-wrap gap-x-4">
              <Switch to="/login" answer={t("Kirish", "Log in")} />
              <Switch to="/signup" answer={t("Hisob ochish", "Create account")} />
            </div>
          )}
        </div>
      ) : (
        <>
          <p className="mt-3">
            {recovery
              ? t("Yangi parol qo‘yish uchun davom eting.", "Continue to set a new password.")
              : t("Hisobingizni ochish uchun tasdiqlang.", "Confirm to open your account.")}
          </p>
          <Unavailable />
          <form {...form} className="mt-6 flex flex-col gap-4">
            <FailureNotice error={failure} />
            <SubmitButton
              busy={busy}
              label={recovery ? t("Davom etish", "Continue") : t("Tasdiqlash", "Confirm")}
              busyLabel={t("Tekshirilmoqda…", "Checking…")}
            />
          </form>
        </>
      )}
    </AuthShell>
  );
}
