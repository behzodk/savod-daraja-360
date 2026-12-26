import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { accountEmail, browserSteps, deleteThenLeave, leave } from "./account";
import { Section } from "./Section";
import { Failure, SaveError } from "@/components/class/States";
import { sameTyped } from "@/components/class/typed";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { downloadExport } from "@/lib/export";
import { useT } from "@/lib/i18n";
import { useDeleteAccount, useExportAll } from "@/lib/queries";

/** Export, log out, delete the account. Not shown in the demo. */
export function DataSection() {
  const t = useT();
  const queryClient = useQueryClient();
  const exportAll = useExportAll();
  const [deleting, setDeleting] = useState(false);
  const [leaving, setLeaving] = useState(false);

  return (
    <Section title={t("Ma’lumotlar", "Data")}>
      <Button
        variant="secondary"
        busy={exportAll.isPending}
        busyLabel={t("Yuklanmoqda…", "Loading…")}
        onClick={() => exportAll.mutate(undefined, { onSuccess: (file) => downloadExport(file) })}
      >
        {t("Hamma ma’lumotni yuklab olish", "Download all data")}
      </Button>
      <SaveError error={exportAll.error} />
      <Button
        variant="secondary"
        busy={leaving}
        onClick={() => {
          setLeaving(true);
          void leave(browserSteps(() => queryClient.clear(), "local"));
        }}
      >
        {t("Hisobdan chiqish", "Log out")}
      </Button>
      <Button variant="secondary" onClick={() => setDeleting(true)}>
        {t("Hisobni o‘chirish", "Delete account")}
      </Button>
      {deleting && <DeleteAccount onClose={() => setDeleting(false)} />}
    </Section>
  );
}

function DeleteAccount({ onClose }: { onClose: () => void }) {
  const t = useT();
  const queryClient = useQueryClient();
  const counts = useExportAll();
  const remove = useDeleteAccount();
  const [email, setEmail] = useState("");
  const [typed, setTyped] = useState("");
  const [working, setWorking] = useState(false);
  const { mutate: count } = counts;

  useEffect(() => {
    count();
    void accountEmail().then(setEmail);
  }, [count]);

  const pupils = counts.data?.students.length;
  const results = counts.data?.assessments.length;

  async function confirm() {
    setWorking(true);
    try {
      await deleteThenLeave(
        () => remove.mutateAsync(),
        // "local": the account is gone, there is nobody left to tell.
        browserSteps(() => queryClient.clear(), "local"),
      );
    } catch {
      setWorking(false);
    }
  }

  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={t(
        "Hisob va undagi hamma narsa o‘chirilsinmi?",
        "Delete the account and everything in it?",
      )}
      text={
        pupils === undefined
          ? t("Yuklanmoqda…", "Loading…")
          : t(
              `${pupils} o‘quvchi va ${results} natija butunlay o‘chadi. Buni qaytarib bo‘lmaydi. Davom etish uchun pochtangizni yozing.`,
              `${pupils} pupils and ${results} results will be permanently deleted. This cannot be undone. Type your email to continue.`,
            )
      }
      verb={t("Butunlay o‘chirish", "Delete permanently")}
      busy={working}
      busyVerb={t("O‘chirilmoqda…", "Deleting…")}
      error={
        remove.error ? (
          <Failure
            error={remove.error}
            message={t("O‘chirilmadi. Qayta urinib ko‘ring.", "Not deleted. Try again.")}
          />
        ) : null
      }
      confirmDisabled={pupils === undefined || !sameTyped(typed, email)}
      onConfirm={() => void confirm()}
    >
      {counts.error && (
        <Notice
          kind="error"
          action={
            <Button variant="secondary" onClick={() => count()}>
              {t("Qayta urinish", "Try again")}
            </Button>
          }
        >
          {t("Ma’lumotlarni yuklab bo‘lmadi.", "Could not load the data.")}
        </Notice>
      )}
      <Field label={t("Pochtangiz", "Your email")}>
        <Input
          type="email"
          value={typed}
          autoComplete="off"
          onChange={(e) => setTyped(e.target.value)}
        />
      </Field>
    </ConfirmDialog>
  );
}
