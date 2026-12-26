import { verdict } from "@/components/record/record";
import { RULE, score } from "@/lib/score";
import type { Assessment, Grade, Passage } from "@/lib/types";

export interface Offered {
  passage: Passage;
  /** When the pupil last read it. */
  readAt?: string;
  /** From the grade below, because the last text was too hard. */
  easier?: boolean;
}

/** Latest reading date per text. `assessments` is newest first. */
function readDates(assessments: Assessment[]): Map<string, string> {
  const dates = new Map<string, string>();
  for (const a of assessments) {
    if (!dates.has(a.passage.id)) dates.set(a.passage.id, a.assessedAt);
  }
  return dates;
}

/** Three texts of the class grade, unread first; own texts come before built-in ones. */
export function offerTexts(
  grade: Grade,
  own: Passage[],
  builtin: Passage[],
  assessments: Assessment[],
): Offered[] {
  const read = readDates(assessments);
  const ofGrade = (g: number): Offered[] =>
    [...own, ...builtin]
      .filter((p) => p.grade === g)
      .map((passage) => ({ passage, readAt: read.get(passage.id) }))
      // Unread first, then the one read longest ago.
      .sort((a, b) => (a.readAt ?? "").localeCompare(b.readAt ?? ""));

  const last = assessments[0];
  const accuracy = last ? verdict(score(last)).accuracy : null;
  const tooHard = accuracy !== null && accuracy < RULE.accuracyLow;
  const easier = tooHard ? ofGrade(grade - 1)[0] : undefined;
  const offered = ofGrade(grade).slice(0, easier ? 2 : 3);
  return easier ? [{ ...easier, easier: true }, ...offered] : offered;
}

/** Every text by grade, own texts first within a grade. */
export function allTexts(own: Passage[], builtin: Passage[], assessments: Assessment[]): Offered[] {
  const read = readDates(assessments);
  return [...own, ...builtin]
    .sort((a, b) => a.grade - b.grade)
    .map((passage) => ({ passage, readAt: read.get(passage.id) }));
}
