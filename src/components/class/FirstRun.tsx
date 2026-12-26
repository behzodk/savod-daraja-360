import { useRef, useState, type FormEvent } from "react";

import { ClassFields } from "./ClassFields";
import { classErrors, parseTarget, type ClassError, type ClassValues } from "./class-values";
import { parseNames } from "./names";
import { NamesField } from "./NamesField";
import { newPupils } from "./pupils";
import { PAGE, SaveError } from "./States";
import { Button } from "@/components/ui/button";
import { LeaveGuard } from "@/components/LeaveGuard";
import { useT } from "@/lib/i18n";
import { useSaveClass, useSaveStudents } from "@/lib/queries";

/** From an empty account to a list of names, on one page. */
export function FirstRun({
  onDone,
  onCancel,
}: {
  onDone: (classId: string) => void;
  /** When there is already a class to go back to. */
  onCancel?: () => void;
}) {
  const t = useT();
  const saveClass = useSaveClass();
  const saveStudents = useSaveStudents();
  // Ids are made once: pressing again after a failure saves the same rows.
  const [classId] = useState(() => crypto.randomUUID());
  const ids = useRef<string[]>([]);
  const [values, setValues] = useState<ClassValues>({ name: "", grade: null, target: "" });
  const [list, setList] = useState("");
  const [errors, setErrors] = useState<ClassError[]>([]);
  const busy = saveClass.isPending || saveStudents.isPending;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = classErrors(values);
    setErrors(found);
    const { names, tooLong } = parseNames(list);
    if (found.length || tooLong.length || !values.grade) {
      const form = event.target as HTMLFormElement;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>("[aria-invalid=true], [role=alert]")?.scrollIntoView({
          block: "center",
        }),
      );
      return;
    }
    const target = parseTarget(values.target);
    try {
      await saveClass.mutateAsync({
        id: classId,
        name: values.name.trim(),
        grade: values.grade,
        targetWcpm: target === "bad" ? null : target,
        archivedAt: null,
      });
      if (names.length) await saveStudents.mutateAsync(newPupils(classId, names, ids.current));
      onDone(classId);
    } catch {
      // Shown below from the mutation.
    }
  }

  return (
    <main className={PAGE}>
      <h1 className="type-title">{t("Sinfingizni kiriting", "Set up your class")}</h1>
      <form noValidate onSubmit={submit} className="mt-6 grid gap-6 lg:grid-cols-2 lg:gap-12">
        <div className="flex max-w-form flex-col gap-4">
          <ClassFields
            value={values}
            onChange={(next) => {
              setValues(next);
              setErrors([]);
            }}
            errors={errors}
            prefill
          />
        </div>
        <div className="max-w-form">
          <NamesField value={list} onChange={setList} />
        </div>
        <LeaveGuard dirty={(values.name + values.target + list).trim() !== "" || !!values.grade} />
        <div className="flex max-w-form flex-col gap-3 lg:col-span-2">
          <SaveError error={saveClass.error ?? saveStudents.error} />
          <div className="flex flex-wrap gap-3">
            <Button
              type="submit"
              size="large"
              busy={busy}
              busyLabel={t("Ochilmoqda…", "Creating…")}
            >
              {t("Sinfni ochish", "Create class")}
            </Button>
            {onCancel && (
              <Button type="button" variant="secondary" size="large" onClick={onCancel}>
                {t("Bekor qilish", "Cancel")}
              </Button>
            )}
          </div>
        </div>
      </form>
    </main>
  );
}
