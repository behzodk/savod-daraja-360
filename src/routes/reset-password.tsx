import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import {
  AuthShell,
  Done,
  FailureNotice,
  PasswordField,
  SubmitButton,
  Switch,
  Unavailable,
} from "@/components/auth/AuthShell";
import { getAuth } from "@/components/auth/client";
import { useAuthForm } from "@/components/auth/form";
import { passwordError, setPassword } from "@/components/auth/logic";
import { pageTitle } from "@/components/auth/title";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/reset-password")({
  head: ({ match }) => pageTitle(match.context.lang, "Yangi parol", "New password"),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const t = useT();
  const router = useRouter();
  // The session comes from the email link, through /confirm. Without one the link is dead.
  const [dead, setDead] = useState(false);
  useEffect(() => {
    void getAuth()
      ?.auth.getSession()
      .then(({ data }) => setDead(!data.session));
  }, []);

  const { form, errors, failure, busy } = useAuthForm<"password">(
    (v) => ({ password: passwordError(v.password) }),
    async (v) => {
      const client = getAuth();
      if (!client) return "failed";
      const error = await setPassword(client.auth, v.password);
      if (error === "dead-link") setDead(true);
      else if (!error) router.history.replace("/app");
      return error;
    },
  );

  return (
    <AuthShell title={t("Yangi parol qo‘ying", "Set a new password")}>
      {dead ? (
        <Done>
          <FailureNotice error="dead-link" />
          <Switch to="/forgot-password" answer={t("Parolni tiklash", "Reset your password")} />
        </Done>
      ) : (
        <>
          <Unavailable />
          <form {...form} className="mt-6 flex flex-col gap-4">
            <PasswordField
              label={t("Parol", "Password")}
              hint={t("Kamida 8 ta belgi", "At least 8 characters")}
              error={errors.password}
              autoComplete="new-password"
            />
            <FailureNotice error={failure} />
            <SubmitButton
              busy={busy}
              label={t("Parolni saqlash", "Save password")}
              busyLabel={t("Saqlanmoqda…", "Saving…")}
            />
          </form>
        </>
      )}
    </AuthShell>
  );
}
