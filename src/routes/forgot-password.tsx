import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import {
  AuthShell,
  Done,
  FailureNotice,
  SubmitButton,
  Switch,
  TextField,
  Unavailable,
} from "@/components/auth/AuthShell";
import { getAuth } from "@/components/auth/client";
import { useAuthForm, useRedirectIfSignedIn } from "@/components/auth/form";
import { emailError, requestReset } from "@/components/auth/logic";
import { pageTitle } from "@/components/auth/title";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/forgot-password")({
  head: ({ match }) => pageTitle(match.context.lang, "Parolni tiklash", "Reset your password"),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const t = useT();
  const router = useRouter();
  const [done, setDone] = useState(false);
  useRedirectIfSignedIn(() => router.history.replace("/app"));

  const { form, errors, failure, busy } = useAuthForm<"email">(
    (v) => ({ email: emailError(v.email) }),
    async (v) => {
      const client = getAuth();
      if (!client) return "failed";
      const error = await requestReset(client.auth, v.email);
      if (!error) setDone(true);
      return error;
    },
  );

  return (
    <AuthShell
      title={t("Parolni tiklash", "Reset your password")}
      below={
        <Switch
          question={t("Hisobingiz bormi?", "Have an account?")}
          to="/login"
          answer={t("Kiring", "Log in")}
        />
      }
    >
      {done ? (
        <Done>
          <p>
            {t(
              "Agar bu pochta bilan hisob ochilgan bo‘lsa, havola yuborildi. Spam jildini ham tekshiring.",
              "If an account uses this email, the link has been sent. Check the spam folder too.",
            )}
          </p>
        </Done>
      ) : (
        <>
          <p className="mt-3">
            {t(
              "Pochtangizni yozing. Yangi parol qo‘yish uchun havola yuboramiz.",
              "Enter your email. We will send a link to set a new password.",
            )}
          </p>
          <Unavailable />
          <form {...form} className="mt-6 flex flex-col gap-4">
            <TextField
              label={t("Elektron pochta", "Email")}
              error={errors.email}
              name="email"
              type="email"
              autoComplete="email"
            />
            <FailureNotice error={failure} />
            <SubmitButton
              busy={busy}
              label={t("Havolani yuborish", "Send the link")}
              busyLabel={t("Yuborilmoqda…", "Sending…")}
            />
          </form>
        </>
      )}
    </AuthShell>
  );
}
