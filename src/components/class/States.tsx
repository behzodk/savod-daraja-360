import { useEffect, useState, type ReactNode } from "react";

import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { StoreError } from "@/lib/store";

export const PAGE = "mx-auto w-full max-w-register px-4 py-6 sm:px-6 lg:px-8";

/** Nothing for the first 300ms, then words. No skeletons. */
export function Loading() {
  const t = useT();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setShow(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <p role="status" className="min-h-11 py-2 text-ink-soft">
      {show ? t("Yuklanmoqda…", "Loading…") : null}
    </p>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <Notice
      kind="error"
      action={
        <Button variant="secondary" onClick={onRetry}>
          {t("Qayta urinish", "Try again")}
        </Button>
      }
    >
      {t(
        "Ma’lumotlarni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
        "Could not load the data. Check your connection and try again.",
      )}
    </Notice>
  );
}

interface Query {
  data: unknown;
  error: unknown;
  refetch: () => unknown;
}

/**
 * Loading and error for one or more queries; `children` runs once all have data.
 * `missing` replaces the error when a row does not exist.
 */
export function QueryStates({
  queries,
  missing,
  children,
}: {
  queries: Query[];
  missing?: ReactNode;
  children: () => ReactNode;
}) {
  const failed = queries.filter((q) => q.data === undefined && q.error);
  if (
    missing &&
    failed.some((q) => q.error instanceof StoreError && q.error.code === "not-found")
  ) {
    return <>{missing}</>;
  }
  if (failed.length) return <LoadError onRetry={() => failed.forEach((q) => void q.refetch())} />;
  if (queries.some((q) => q.data === undefined)) return <Loading />;
  return <>{children()}</>;
}

const isSignedOut = (error: unknown) =>
  error instanceof StoreError && error.code === "unauthenticated";

/** A new tab, so that what is on this page stays. */
function LoginAgain() {
  const t = useT();
  return (
    <Button variant="secondary" asChild>
      <a href="/login" target="_blank" rel="noreferrer">
        {t("Qayta kirish", "Log in again")}
      </a>
    </Button>
  );
}

/** What a dialog says when its work failed: `message`, or a way to log in again. */
export function Failure({ error, message }: { error: unknown; message: string }) {
  const t = useT();
  if (!isSignedOut(error)) return message;
  return (
    <div className="flex flex-col items-start gap-2">
      {t(
        "Hisobdan chiqib qolgansiz. Qayta kiring, keyin yana urinib ko‘ring.",
        "You have been signed out. Log in again, then try once more.",
      )}
      <LoginAgain />
    </div>
  );
}

/** "Not saved": what was typed stays on the page. */
export function SaveError({ error }: { error: unknown }) {
  const t = useT();
  if (!error) return null;
  if (isSignedOut(error)) {
    return (
      <Notice kind="error" action={<LoginAgain />}>
        {t(
          "Saqlanmadi: hisobdan chiqib qolgansiz. Yozganlaringiz shu sahifada turibdi. Qayta kiring, keyin yana saqlang.",
          "Not saved: you have been signed out. What you entered is still on this page. Log in again, then save.",
        )}
      </Notice>
    );
  }
  const limit = error instanceof StoreError && error.code === "limit";
  return (
    <Notice kind="error">
      {limit
        ? t(
            "Saqlanmadi: hisobdagi eng ko‘p songa yetildi.",
            "Not saved: the account has reached its maximum.",
          )
        : t(
            "Saqlanmadi. Yozganlaringiz shu sahifada turibdi. Qayta urinib ko‘ring.",
            "Not saved. What you entered is still on this page. Try again.",
          )}
    </Notice>
  );
}
