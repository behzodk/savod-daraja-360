import { createFileRoute, useRouter } from "@tanstack/react-router";
import { z } from "zod";

import {
  AuthShell,
  FailureNotice,
  PasswordField,
  SubmitButton,
  Switch,
  TextField,
  Unavailable,
} from "@/components/auth/AuthShell";
import { getAuth } from "@/components/auth/client";
import { useAuthForm, useRedirectIfSignedIn } from "@/components/auth/form";
import { emailError, logIn, safeNext } from "@/components/auth/logic";
import { pageTitle } from "@/components/auth/title";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ next: z.string().optional().catch(undefined) }),
  head: ({ match }) => pageTitle(match.context.lang, "Kirish", "Log in"),
  component: LoginPage,
});

function LoginPage() {
  const t = useT();
  const router = useRouter();
  const { next } = Route.useSearch();
  const go = () => router.history.replace(safeNext(next));
  useRedirectIfSignedIn(go);

  const { form, errors, failure, busy } = useAuthForm<"email" | "password">(
    (v) => ({
      email: emailError(v.email),
      password: v.password ? undefined : "empty-password",
    }),
    async (v) => {
      const client = getAuth();
      if (!client) return "failed";
      const error = await logIn(client.auth, v.email, v.password);
      if (!error) go();
      return error;
    },
  );

  return (
    <AuthShell
      title={t("Hisobingizga kiring", "Log in")}
      below={
        <Switch
          question={t("Hisobingiz yo‘qmi?", "No account?")}
          to="/signup"
          answer={t("Hisob oching", "Create one")}
        />
      }
    >
      <Unavailable />
      <form {...form} className="mt-6 flex flex-col gap-4">
        <TextField
          label={t("Elektron pochta", "Email")}
          error={errors.email}
          name="email"
          type="email"
          autoComplete="email"
        />
        <PasswordField
          label={t("Parol", "Password")}
          error={errors.password}
          autoComplete="current-password"
        />
        <FailureNotice error={failure} />
        <SubmitButton
          busy={busy}
          label={t("Kirish", "Log in")}
          busyLabel={t("Kirilmoqda…", "Logging in…")}
        />
      </form>
      <div className="mt-3">
        <Switch
          to="/forgot-password"
          answer={t("Parolni unutdingizmi?", "Forgot your password?")}
        />
      </div>
    </AuthShell>
  );
}
