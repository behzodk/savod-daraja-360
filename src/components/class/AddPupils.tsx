import { useRef, useState, type FormEvent } from "react";

import { parseNames } from "./names";
import { NamesField } from "./NamesField";
import { newPupils } from "./pupils";
import { SaveError } from "./States";
import { Button } from "@/components/ui/button";
import { LeaveGuard } from "@/components/LeaveGuard";
import { useT } from "@/lib/i18n";
import { useSaveStudents } from "@/lib/queries";
import type { Student } from "@/lib/types";

export function AddPupils({
  classId,
  pupils,
  onDone,
}: {
  classId: string;
  /** Every pupil of the class, archived ones included: numbers are not reused. */
  pupils: Student[];
  onDone?: () => void;
}) {
  const t = useT();
  const save = useSaveStudents();
  const ids = useRef<string[]>([]);
  const [list, setList] = useState("");
  const existing = pupils.filter((p) => !p.archivedAt).map((p) => p.name);
  const { names, tooLong } = parseNames(list, existing);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!names.length || tooLong.length) return;
    const last = Math.max(0, ...pupils.map((p) => p.position));
    save.mutate(newPupils(classId, names, ids.current, last), {
      onSuccess: () => {
        ids.current = [];
        setList("");
        onDone?.();
      },
    });
  }

  return (
    <form onSubmit={submit} className="flex max-w-form flex-col gap-3">
      <NamesField value={list} onChange={setList} existing={existing} />
      <LeaveGuard dirty={list.trim() !== ""} />
      <SaveError error={save.error} />
      <Button
        type="submit"
        busy={save.isPending}
        busyLabel={t("Saqlanmoqda…", "Saving…")}
        disabled={!names.length || tooLong.length > 0}
      >
        {t(`${names.length} o‘quvchini qo‘shish`, `Add ${names.length} pupils`)}
      </Button>
    </form>
  );
}
