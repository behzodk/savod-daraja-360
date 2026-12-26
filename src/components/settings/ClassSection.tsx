import { useNavigate } from "@tanstack/react-router";
import { useRef, useState, type FormEvent, type RefObject } from "react";

import { Section } from "./Section";
import { ClassFields } from "@/components/class/ClassFields";
import {
  classChanged,
  classErrors,
  parseTarget,
  type ClassError,
  type ClassValues,
} from "@/components/class/class-values";
import { DeleteByName } from "@/components/class/DeleteByName";
import { Failure, QueryStates, SaveError } from "@/components/class/States";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LeaveGuard } from "@/components/LeaveGuard";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import {
  useClasses,
  useDeleteClass,
  useSaveClass,
  useSaveStudents,
  useStudents,
} from "@/lib/queries";
import { useSpace } from "@/lib/space";
import type { Class } from "@/lib/types";

export function ClassSection() {
  const t = useT();
  const classes = useClasses(true);
  const save = useSaveClass();
  const [chosen, setChosen] = useState<string>();
  // Set while the class form holds unsaved typing; switching class would drop it.
  const dirty = useRef(false);
  const [switching, setSwitching] = useState<string>();

  const active = classes.data?.filter((c) => !c.archivedAt) ?? [];
  const archived = classes.data?.filter((c) => c.archivedAt) ?? [];
  const current = active.find((c) => c.id === chosen) ?? active[0];

  return (
    <Section
      title={current ? t(`${current.name} sinf`, `Class ${current.name}`) : t("Sinf", "Class")}
    >
      <QueryStates queries={[classes]}>
        {() => (
          <>
            {active.length > 1 && (
              <label className="flex w-full flex-col gap-1">
                <span className="font-[560]">{t("Qaysi sinf?", "Which class?")}</span>
                <select
                  value={current?.id}
                  onChange={(e) =>
                    dirty.current ? setSwitching(e.target.value) : setChosen(e.target.value)
                  }
                  className="min-h-11 rounded-field border border-control bg-paper px-3"
                >
                  {active.map((c) => (
                    <option key={c.id} value={c.id}>
                      {t(`${c.name} sinf`, `Class ${c.name}`)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {current ? <OneClass key={current.id} cls={current} dirtyRef={dirty} /> : <NoClass />}
            <ConfirmDialog
              open={switching !== undefined}
              onOpenChange={() => setSwitching(undefined)}
              title={t("Boshqa sinfga o‘tasizmi?", "Switch class?")}
              text={t("O‘zgarishlar saqlanmaydi.", "Your changes will not be saved.")}
              verb={t("O‘tish", "Switch")}
              onConfirm={() => {
                setChosen(switching);
                setSwitching(undefined);
              }}
            />
            {archived.length > 0 && (
              <div className="w-full">
                <h3 className="font-[560]">{t("Arxivdagi sinflar", "Archived classes")}</h3>
                <ul className="mt-1 border-t border-rule">
                  {archived.map((c) => (
                    <li
                      key={c.id}
                      className="flex items-center justify-between gap-3 border-b border-rule py-1"
                    >
                      <span className="min-w-0 break-words">{c.name}</span>
                      <Button
                        variant="text"
                        aria-label={t(`${c.name}: qaytarish`, `Bring back ${c.name}`)}
                        onClick={() => save.mutate({ ...c, archivedAt: null })}
                      >
                        {t("Qaytarish", "Bring back")}
                      </Button>
                    </li>
                  ))}
                </ul>
                <SaveError error={save.error} />
              </div>
            )}
          </>
        )}
      </QueryStates>
    </Section>
  );
}

function NoClass() {
  const t = useT();
  const space = useSpace();
  const navigate = useNavigate();
  return (
    <Button onClick={() => void navigate({ to: "/$space", params: { space } })}>
      {t("Sinfingizni kiriting", "Set up your class")}
    </Button>
  );
}

function OneClass({ cls, dirtyRef }: { cls: Class; dirtyRef: RefObject<boolean> }) {
  const t = useT();
  const save = useSaveClass();
  const archive = useSaveClass();
  const remove = useDeleteClass();
  const restore = useSaveStudents();
  const students = useStudents(cls.id, true);
  const [values, setValues] = useState<ClassValues>({
    name: cls.name,
    grade: cls.grade,
    target: cls.targetWcpm === null ? "" : String(cls.targetWcpm),
  });
  const [errors, setErrors] = useState<ClassError[]>([]);
  const [dialog, setDialog] = useState<"archive" | "delete" | null>(null);
  const archived = students.data?.filter((s) => s.archivedAt) ?? [];

  const dirty = !save.isSuccess && classChanged(cls, values);
  dirtyRef.current = dirty;

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = classErrors(values);
    setErrors(found);
    const target = parseTarget(values.target);
    if (found.length || !values.grade || target === "bad") return;
    save.mutate({
      id: cls.id,
      name: values.name.trim(),
      grade: values.grade,
      targetWcpm: target,
      archivedAt: cls.archivedAt,
    });
  }

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col items-start gap-4">
        <div className="flex w-full flex-col gap-4">
          <ClassFields
            value={values}
            errors={errors}
            onChange={(next) => {
              setValues(next);
              setErrors([]);
              save.reset();
            }}
          />
        </div>
        <p className="text-small text-ink-soft">
          {t(
            "O‘zgarish faqat keyingi tinglashlarga ta’sir qiladi.",
            "The change affects future sessions only.",
          )}
        </p>
        <LeaveGuard dirty={dirty} />
        <SaveError error={save.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" busy={save.isPending} busyLabel={t("Saqlanmoqda…", "Saving…")}>
            {t("Saqlash", "Save")}
          </Button>
          <span role="status" className="text-small text-ink-soft">
            {save.isSuccess && t("Saqlandi", "Saved")}
          </span>
        </div>
      </form>

      <QueryStates queries={[students]}>
        {() =>
          archived.length > 0 ? (
            <div className="w-full">
              <h3 className="font-[560]">{t("Arxivdagi o‘quvchilar", "Archived pupils")}</h3>
              <ul className="mt-1 border-t border-rule">
                {archived.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-3 border-b border-rule py-1"
                  >
                    <span className="min-w-0 break-words">{s.name}</span>
                    <Button
                      variant="text"
                      aria-label={t(`${s.name}: qaytarish`, `Bring back ${s.name}`)}
                      onClick={() => restore.mutate([{ ...s, archivedAt: null }])}
                    >
                      {t("Qaytarish", "Bring back")}
                    </Button>
                  </li>
                ))}
              </ul>
              <SaveError error={restore.error} />
            </div>
          ) : null
        }
      </QueryStates>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setDialog("archive")}>
          {t("Sinfni arxivga olish", "Archive the class")}
        </Button>
        <Button variant="secondary" onClick={() => setDialog("delete")}>
          {t("Sinfni o‘chirish", "Delete the class")}
        </Button>
      </div>

      <ConfirmDialog
        open={dialog === "archive"}
        onOpenChange={() => setDialog(null)}
        title={t("Sinfni arxivga olish", "Archive the class")}
        text={t(
          `${cls.name} sinf ro‘yxatdan olinadi. Natijalar saqlanadi, shu yerdan qaytarish mumkin.`,
          `Class ${cls.name} is put away. The results are kept, and you can bring it back here.`,
        )}
        verb={t("Arxivga olish", "Archive")}
        busy={archive.isPending}
        busyVerb={t("Saqlanmoqda…", "Saving…")}
        error={
          archive.error ? (
            <Failure
              error={archive.error}
              message={t("Saqlanmadi. Qayta urinib ko‘ring.", "Not saved. Try again.")}
            />
          ) : null
        }
        onConfirm={() =>
          archive.mutate(
            { ...cls, archivedAt: new Date().toISOString() },
            { onSuccess: () => setDialog(null) },
          )
        }
      />
      <DeleteByName
        open={dialog === "delete"}
        onOpenChange={() => {
          setDialog(null);
          remove.reset();
        }}
        name={cls.name}
        title={t(
          `${cls.name} sinf, o‘quvchilari va natijalari o‘chirilsinmi?`,
          `Delete class ${cls.name}, its pupils and all their results?`,
        )}
        busy={remove.isPending}
        error={remove.error}
        onConfirm={() => remove.mutate(cls.id, { onSuccess: () => setDialog(null) })}
      />
    </>
  );
}
