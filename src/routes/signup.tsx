import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import {
  AuthShell,
  Done,
  FailureNotice,
  PasswordField,
  SubmitButton,
  Switch,
  TextField,
  Unavailable,
} from "@/components/auth/AuthShell";
import { getAuth } from "@/components/auth/client";
import { useAuthForm, useRedirectIfSignedIn } from "@/components/auth/form";
import { emailError, passwordError, signUp } from "@/components/auth/logic";
import { pageTitle } from "@/components/auth/title";
import { useT } from "@/lib/i18n";
import { LIMITS } from "@/lib/types";

export const Route = createFileRoute("/signup")({
  head: ({ match }) => pageTitle(match.context.lang, "Hisob ochish", "Create account"),
  component: SignupPage,
});

function SignupPage() {
  const t = useT();
  const router = useRouter();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const go = () => router.history.replace("/app");
  useRedirectIfSignedIn(go);

  const { form, errors, failure, busy } = useAuthForm<"name" | "email" | "password">(
    (v) => ({
      name: v.name.trim() ? undefined : "empty-name",
      email: emailError(v.email),
      password: passwordError(v.password),
    }),
    async (v) => {
      const client = getAuth();
      if (!client) return "failed";
      const result = await signUp(
        client.auth,
        { fullName: v.name, email: v.email, password: v.password },
        client.saveName,
      );
      if (result.status === "error") return result.error;
      if (result.status === "signed-in") go();
      else setSentTo(v.email.trim());
      return null;
    },
  );

  return (
    <AuthShell
      title={
        sentTo
          ? t("Pochtangizni oching", "Check your email")
          : t("O‘qituvchi hisobini oching", "Create a teacher account")
      }
      below={
        <Switch
          question={t("Hisobingiz bormi?", "Have an account?")}
          to="/login"
          answer={t("Kiring", "Log in")}
        />
      }
    >
      {sentTo ? (
        <Done>
          <p className="[overflow-wrap:anywhere]">
            {t(
              `${sentTo} manziliga tasdiqlash havolasini yubordik.`,
              `We sent a confirmation link to ${sentTo}.`,
            )}
          </p>
        </Done>
      ) : (
        <>
          <Unavailable />
          <form {...form} className="mt-6 flex flex-col gap-4">
            <TextField
              label={t("Ismingiz va familiyangiz", "Your full name")}
              error={errors.name}
              name="name"
              autoComplete="name"
              maxLength={LIMITS.personName}
            />
            <TextField
              label={t("Elektron pochta", "Email")}
              error={errors.email}
              name="email"
              type="email"
              autoComplete="email"
            />
            <PasswordField
              label={t("Parol", "Password")}
              hint={t("Kamida 8 ta belgi", "At least 8 characters")}
              error={errors.password}
              autoComplete="new-password"
            />
            <FailureNotice error={failure} />
            <SubmitButton
              busy={busy}
              label={t("Hisob ochish", "Create account")}
              busyLabel={t("Ochilmoqda…", "Creating…")}
            />
          </form>
          <p className="mt-4 text-small text-ink-soft">
            {t(
              "Hisob ochish orqali siz bolalar ma’lumoti qanday saqlanishi bilan tanishganingizni bildirasiz.",
              "By creating an account you confirm you have read how children’s data is kept.",
            )}{" "}
            <Link to="/privacy" className="underline underline-offset-4">
              {t("Maxfiylik", "Privacy")}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
