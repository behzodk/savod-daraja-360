import { Link, useHydrated } from "@tanstack/react-router";
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type ReactNode,
} from "react";

import { AUTH_ERRORS } from "./copy";
import type { AuthErrorKey } from "./logic";
import { LangToggle } from "@/components/LangToggle";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { supabaseConfig } from "@/lib/env";
import { useT } from "@/lib/i18n";

const RhythmPage = lazy(() => import("./RhythmPage"));
const WIDE = "(min-width: 1024px)";

/** False on the server and on a phone, where the second page is not even loaded. */
const useWide = () =>
  useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );

/**
 * The whole page is the green cover; the form is its white label. From 1024px a second page
 * lies to its right: a real reading, as rhythm. `below` sits on the green, so no soft ink and no pen red there.
 */
export function AuthShell({
  title,
  children,
  below,
}: {
  title: string;
  children: ReactNode;
  below?: ReactNode;
}) {
  const wide = useWide();
  return (
    <div className="flex min-h-dvh flex-col bg-cover">
      <header className="flex min-h-14 items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="wordmark inline-flex min-h-11 items-center">
          Savod360
        </Link>
        <LangToggle />
      </header>
      <main className="px-4 pt-4 pb-12 sm:px-6 sm:pt-12 lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,36rem)] lg:items-start lg:justify-center lg:gap-12 lg:px-8 lg:pt-12">
        <div className="max-w-form">
          <div className="rounded-sheet border border-cover-deep bg-paper p-4 sm:p-8">
            <h1 className="type-title">{title}</h1>
            {children}
          </div>
          {below && <div className="mt-3 px-4 sm:px-8">{below}</div>}
        </div>
        {wide && (
          <Suspense fallback={null}>
            <RhythmPage />
          </Suspense>
        )}
      </main>
    </div>
  );
}

/** "No account? Create one": the question is text, the answer a link. */
export function Switch({
  question,
  to,
  answer,
}: {
  question?: string;
  to: "/login" | "/signup" | "/forgot-password";
  answer: string;
}) {
  return (
    <p className="flex flex-wrap items-center gap-x-2">
      {question && <span>{question}</span>}
      <Link to={to} className="inline-flex min-h-11 items-center underline underline-offset-4">
        {answer}
      </Link>
    </p>
  );
}

export function FailureNotice({ error }: { error: AuthErrorKey | null }) {
  const t = useT();
  if (!error) return null;
  return <Notice kind="error">{t(...AUTH_ERRORS[error])}</Notice>;
}

/** Shown, with the form disabled, when the project has no Supabase settings. */
export function Unavailable() {
  const t = useT();
  if (supabaseConfig) return null;
  return (
    <Notice
      className="mt-4"
      action={
        <a href="/demo" className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t("Namunani ko‘rish", "See the sample")}
        </a>
      }
    >
      {t(
        "Hozircha hisob ochib bo‘lmaydi. Namuna sinf ishlayapti.",
        "Accounts are not available right now. The sample class works.",
      )}
    </Notice>
  );
}

/** Stays disabled until the page is interactive, so an early click cannot submit natively. */
export function SubmitButton({
  busy,
  label,
  busyLabel,
}: {
  busy: boolean;
  label: string;
  busyLabel: string;
}) {
  const hydrated = useHydrated();
  return (
    <Button
      type="submit"
      busy={busy}
      busyLabel={busyLabel}
      disabled={!hydrated || !supabaseConfig}
      className="w-full sm:w-auto sm:self-start"
    >
      {label}
    </Button>
  );
}

export function TextField({
  label,
  error,
  hint,
  ...props
}: ComponentProps<typeof Input> & { label: string; hint?: string; error?: AuthErrorKey }) {
  const t = useT();
  return (
    <Field label={label} hint={hint} error={error && t(...AUTH_ERRORS[error])}>
      <Input disabled={!supabaseConfig} {...props} />
    </Field>
  );
}

function PasswordInput(props: ComponentProps<typeof Input>) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <div className="flex items-center gap-3">
      <Input {...props} type={shown ? "text" : "password"} />
      <Button
        type="button"
        variant="text"
        // The wider label of the two, so the field does not jump.
        className="min-w-[5.5rem] shrink-0"
        disabled={props.disabled}
        aria-controls={props.id}
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        {shown ? t("Yashirish", "Hide") : t("Ko‘rsatish", "Show")}
      </Button>
    </div>
  );
}

export function PasswordField({
  label,
  hint,
  error,
  autoComplete,
}: {
  label: string;
  hint?: string;
  error?: AuthErrorKey;
  autoComplete: "current-password" | "new-password";
}) {
  const t = useT();
  return (
    <Field label={label} hint={hint} error={error && t(...AUTH_ERRORS[error])}>
      <PasswordInput
        name="password"
        autoComplete={autoComplete}
        disabled={!supabaseConfig}
        spellCheck={false}
        autoCapitalize="none"
      />
    </Field>
  );
}

/** A message that replaces a form: focus moves to it, so it is read out. */
export function Done({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} className="mt-4 flex flex-col gap-3">
      {children}
    </div>
  );
}
