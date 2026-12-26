import { useState } from "react";

import { createSaver } from "./saver";
import { SaveError } from "@/components/class/States";
import { LeaveGuard } from "@/components/LeaveGuard";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
import { LIMITS } from "@/lib/types";

/** Saved when the teacher leaves the box. */
export function NoteField({
  label,
  hint,
  value,
  onSave,
  error,
}: {
  label: string;
  hint?: string;
  value: string;
  /** Resolves once saved; rejects otherwise. */
  onSave: (note: string) => Promise<unknown>;
  error: unknown;
}) {
  const t = useT();
  const [note, setNote] = useState(value);
  const [saver] = useState(() => createSaver(value));
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");

  async function save() {
    if (!saver.dirty(note)) return true;
    setState("saving");
    const ok = await saver.save(note, onSave);
    setState(ok ? "saved" : "idle");
    return ok;
  }

  return (
    <div className="flex flex-col gap-1">
      <Field label={label} hint={hint}>
        <Textarea
          rows={3}
          value={note}
          maxLength={LIMITS.note}
          onChange={(e) => {
            setNote(e.target.value);
            setState("idle");
          }}
          onBlur={() => void save()}
        />
      </Field>
      <p aria-live="polite" className="min-h-5 text-small text-ink-soft">
        {state === "saving" && t("Saqlanmoqda…", "Saving…")}
        {state === "saved" && t("Saqlandi", "Saved")}
      </p>
      <SaveError error={state === "idle" ? error : null} />
      <LeaveGuard dirty={saver.dirty(note)} block={async () => !(await save())} />
    </div>
  );
}
