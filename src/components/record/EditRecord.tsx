import { useState } from "react";

import { SpellingResult } from "./ReadingSummary";
import { PAGE, SaveError } from "@/components/class/States";
import { LeaveGuard } from "@/components/LeaveGuard";
import { ObservationEditor } from "@/components/listen/ObservationEditor";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useSaveAssessment } from "@/lib/queries";
import { LIMITS, type Assessment, type Observation } from "@/lib/types";

/** The check and understand steps again. Passage and date stay as they were. */
export function EditRecord({
  assessment,
  name,
  onClose,
}: {
  assessment: Assessment;
  name: string;
  onClose: () => void;
}) {
  const t = useT();
  const save = useSaveAssessment();
  const [value, setValue] = useState<Observation>(assessment);
  const [spelling, setSpelling] = useState(assessment.passage.spelling);
  const dirty =
    spelling !== assessment.passage.spelling ||
    JSON.stringify(value) !== JSON.stringify(assessment);

  function submit() {
    save.mutate(
      {
        ...assessment,
        passage: { ...assessment.passage, spelling },
        seconds: Math.min(LIMITS.seconds, Math.max(0, value.seconds)),
        lastWord: value.lastWord,
        marks: value.marks
          .slice(0, LIMITS.marks)
          .map((m) => (m.said ? { ...m, said: m.said.slice(0, LIMITS.said) } : m)),
        retell: value.retell,
        answers: value.answers,
        ...(value.speech && { speech: value.speech }),
      },
      { onSuccess: onClose },
    );
  }

  return (
    <main className={PAGE}>
      <h1 className="type-title">{t(`Tahrirlash: ${name}`, `Edit: ${name}`)}</h1>
      <div className="mt-6">
        {spelling && <SpellingResult value={spelling} onChange={setSpelling} />}
        <ObservationEditor value={value} onChange={setValue} />
        <div className="mt-8 flex flex-col gap-3">
          <SaveError error={save.error} />
          <div className="flex flex-wrap gap-3">
            <Button
              size="large"
              busy={save.isPending}
              busyLabel={t("Saqlanmoqda…", "Saving…")}
              onClick={submit}
            >
              {t("Saqlash", "Save")}
            </Button>
            <Button size="large" variant="secondary" onClick={onClose}>
              {t("Bekor qilish", "Cancel")}
            </Button>
          </div>
        </div>
      </div>
      <LeaveGuard dirty={dirty} />
    </main>
  );
}
