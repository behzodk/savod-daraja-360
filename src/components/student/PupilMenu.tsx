import { useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";

import { DeleteByName } from "@/components/class/DeleteByName";
import { Failure, SaveError } from "@/components/class/States";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useDeleteStudent, useSaveStudents } from "@/lib/queries";
import { useSpace } from "@/lib/space";
import { LIMITS, type Student } from "@/lib/types";

type Action = "rename" | "number" | "archive" | "delete";

/** Rename, change number, archive, delete. */
export function PupilMenu({ student }: { student: Student }) {
  const t = useT();
  const space = useSpace();
  const navigate = useNavigate();
  const save = useSaveStudents();
  const remove = useDeleteStudent();
  const [action, setAction] = useState<Action | null>(null);
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);

  const toClass = () =>
    void navigate({
      to: "/$space",
      params: { space },
      search: { class: student.classId },
      // Archived or deleted: there is nothing left to stay for.
      ignoreBlocker: true,
    });

  function open(next: Action) {
    save.reset();
    remove.reset();
    setInvalid(false);
    setValue(next === "rename" ? student.name : String(student.position));
    setAction(next);
  }
  const close = () => setAction(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = value.trim();
    const position = /^\d+$/.test(name) ? Number(name) : 0;
    const ok =
      action === "rename"
        ? name.length > 0 && [...name].length <= LIMITS.personName
        : position >= 1 && position <= LIMITS.position;
    setInvalid(!ok);
    if (!ok) return;
    save.mutate([{ ...student, ...(action === "rename" ? { name } : { position }) }], {
      onSuccess: close,
    });
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">{t("Yana", "More")}</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => open("rename")}>
            {t("Ismni o‘zgartirish", "Rename")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => open("number")}>
            {t("Raqamni o‘zgartirish", "Change number")}
          </DropdownMenuItem>
          {!student.archivedAt && (
            <DropdownMenuItem onSelect={() => open("archive")}>
              {t("Arxivga olish", "Move to archive")}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => open("delete")}>
            {t("O‘chirish", "Delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={action === "rename" || action === "number"} onOpenChange={close}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>
              {action === "rename"
                ? t("Ismni o‘zgartirish", "Rename")
                : t("Raqamni o‘zgartirish", "Change number")}
            </DialogTitle>
          </DialogHeader>
          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <Field
              label={
                action === "rename"
                  ? t("Ism", "Name")
                  : t("Jurnaldagi raqam", "Number in the register")
              }
              error={
                invalid &&
                (action === "rename"
                  ? t("Ismni yozing.", "Enter a name.")
                  : t("1 dan 999 gacha raqam yozing.", "Enter a number from 1 to 999."))
              }
            >
              <Input
                value={value}
                maxLength={action === "rename" ? LIMITS.personName : 3}
                inputMode={action === "rename" ? undefined : "numeric"}
                autoComplete="off"
                onChange={(e) => setValue(e.target.value)}
              />
            </Field>
            <SaveError error={save.error} />
            <Button type="submit" busy={save.isPending} busyLabel={t("Saqlanmoqda…", "Saving…")}>
              {t("Saqlash", "Save")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={action === "archive"}
        onOpenChange={close}
        title={t("Arxivga olish", "Move to archive")}
        text={t(
          `${student.name} ro‘yxatdan olinadi. Natijalari saqlanadi, sozlamalardan qaytarish mumkin.`,
          `${student.name} leaves the register. The results are kept, and you can bring them back in settings.`,
        )}
        verb={t("Arxivga olish", "Move to archive")}
        busy={save.isPending}
        busyVerb={t("Saqlanmoqda…", "Saving…")}
        error={
          save.error ? (
            <Failure
              error={save.error}
              message={t("Saqlanmadi. Qayta urinib ko‘ring.", "Not saved. Try again.")}
            />
          ) : null
        }
        onConfirm={() =>
          save.mutate([{ ...student, archivedAt: new Date().toISOString() }], {
            onSuccess: () => {
              close();
              toClass();
            },
          })
        }
      />

      <DeleteByName
        open={action === "delete"}
        onOpenChange={close}
        name={student.name}
        title={t(
          `${student.name} va barcha natijalari o‘chirilsinmi?`,
          `Delete ${student.name} and all their results?`,
        )}
        busy={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate(student.id, { onSuccess: toClass })}
      />
    </>
  );
}
