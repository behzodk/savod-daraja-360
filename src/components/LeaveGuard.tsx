import { useBlocker } from "@tanstack/react-router";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useT } from "@/lib/i18n";

/** Asks before typed, unsaved work is left behind: by a link, Back, or closing the tab. */
export function LeaveGuard({
  dirty,
  block,
  onLeave,
}: {
  dirty: boolean;
  /** Asked when leaving: false lets the teacher go, for work that could still be saved. */
  block?: () => Promise<boolean>;
  onLeave?: () => void;
}) {
  const t = useT();
  const blocker = useBlocker({
    shouldBlockFn: () => (block ? block() : true),
    enableBeforeUnload: () => dirty,
    disabled: !dirty,
    withResolver: true,
  });
  return (
    <ConfirmDialog
      open={blocker.status === "blocked"}
      onOpenChange={(open) => !open && blocker.reset?.()}
      title={t("Sahifadan chiqasizmi?", "Leave this page?")}
      text={t("O‘zgarishlar saqlanmaydi.", "Your changes will not be saved.")}
      verb={t("Chiqish", "Leave")}
      onConfirm={() => {
        onLeave?.();
        blocker.proceed?.();
      }}
    />
  );
}
