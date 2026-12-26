import { useEffect, useRef, useState, type FormEvent } from "react";

import type { AuthErrorKey, Errors } from "./logic";
import { usableSession } from "@/lib/session";
import { getSupabase } from "@/lib/supabase/browser";

/**
 * Validates on submit and from then on at every change; focus goes to the first wrong field.
 * Inputs are uncontrolled, so nothing typed before hydration is lost.
 */
export function useAuthForm<F extends string>(
  validate: (values: Record<F, string>) => Errors<F>,
  send: (values: Record<F, string>) => Promise<AuthErrorKey | null>,
) {
  const [errors, setErrors] = useState<Errors<F>>({});
  const [failure, setFailure] = useState<AuthErrorKey | null>(null);
  const [busy, setBusy] = useState(false);
  const submitted = useRef(false);

  const read = (form: HTMLFormElement) =>
    Object.fromEntries(new FormData(form)) as Record<F, string>;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = read(form);
    const found = validate(values);
    submitted.current = true;
    setErrors(found);
    setFailure(null);
    const first = (Object.keys(found) as F[]).find((name) => found[name]);
    if (first) {
      (form.elements.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }
    setBusy(true);
    const error = await send(values);
    // On success the button stays busy until the next screen replaces it.
    if (error) {
      setFailure(error);
      setBusy(false);
    }
  }

  return {
    errors,
    failure,
    busy,
    form: {
      // "post" keeps the password out of the address if the browser ever submits by itself.
      method: "post" as const,
      noValidate: true,
      onSubmit,
      onChange: (event: FormEvent<HTMLFormElement>) => {
        setFailure(null);
        if (submitted.current) setErrors(validate(read(event.currentTarget)));
      },
    },
  };
}

/** A signed-in visitor has nothing to do on these pages. */
export function useRedirectIfSignedIn(go: () => void) {
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    let live = true;
    const auth = getSupabase()?.auth;
    if (auth) {
      void usableSession(auth).then((usable) => {
        if (live && usable) goRef.current();
      });
    }
    return () => {
      live = false;
    };
  }, []);
}
