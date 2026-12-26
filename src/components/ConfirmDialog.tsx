import type { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { Notice } from "./Notice";

/**
 * Before deleting or leaving. Controlled, and it does not close on confirm: the parent closes
 * it when the work has succeeded, so busy and error states stay in view.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  text,
  verb,
  onConfirm,
  cancelLabel,
  busy,
  busyVerb,
  error,
  confirmDisabled,
  preferCancel,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  text: ReactNode;
  verb: string;
  onConfirm: () => void;
  cancelLabel?: string;
  busy?: boolean;
  /** The "-ing" form of `verb`. */
  busyVerb?: string;
  error?: ReactNode;
  confirmDisabled?: boolean;
  /** Staying is the better choice, so it is the one that stands out. */
  preferCancel?: boolean;
  /** Extra fields, such as typing the name of what is deleted. */
  children?: ReactNode;
}) {
  const t = useT();
  return (
    <AlertDialog open={open} onOpenChange={(next) => (busy ? undefined : onOpenChange(next))}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        {error && <Notice kind="error">{error}</Notice>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy} variant={preferCancel ? "primary" : undefined}>
            {cancelLabel ?? t("Bekor qilish", "Cancel")}
          </AlertDialogCancel>
          <Button
            variant={preferCancel ? "secondary" : undefined}
            busy={busy}
            busyLabel={busyVerb}
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {verb}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
