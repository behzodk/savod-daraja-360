import { useState, type ReactNode } from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { Failure } from "./States";
import { sameTyped } from "./typed";

/** Deleting a class or a pupil takes its results with it, so the name has to be typed. */
export function DeleteByName({
  open,
  onOpenChange,
  name,
  title,
  onConfirm,
  busy,
  error,
  text,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  title: ReactNode;
  text?: ReactNode;
  onConfirm: () => void;
  busy: boolean;
  error: unknown;
}) {
  const t = useT();
  const [typed, setTyped] = useState("");
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => {
        setTyped("");
        onOpenChange(next);
      }}
      title={title}
      text={text ?? t("Buni qaytarib bo‘lmaydi.", "This cannot be undone.")}
      verb={t("O‘chirish", "Delete")}
      busy={busy}
      busyVerb={t("O‘chirilmoqda…", "Deleting…")}
      error={
        error ? (
          <Failure
            error={error}
            message={t("O‘chirilmadi. Qayta urinib ko‘ring.", "Not deleted. Try again.")}
          />
        ) : null
      }
      confirmDisabled={!sameTyped(typed, name)}
      onConfirm={onConfirm}
    >
      <Field label={t(`Tasdiqlash uchun yozing: ${name}`, `To confirm, type: ${name}`)}>
        <Input value={typed} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}
