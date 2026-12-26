import type { RegisterRow } from "./Register";
import { verdict } from "@/components/record/record";
import { score } from "@/lib/score";
import { LIMITS, type Assessment, type Student } from "@/lib/types";

/** Each pupil with the latest reading, concluded from as the result page does. */
export function registerRows(pupils: Student[], latest: Assessment[]): RegisterRow[] {
  const results = new Map(latest.map((a) => [a.studentId, a]));
  return pupils.map((student) => {
    const assessment = results.get(student.id);
    return {
      student,
      result: assessment && { assessment, score: verdict(score(assessment)) },
    };
  });
}

/** New register rows, numbered after the last one. Ids are passed in, so a retry adds nothing twice. */
export function newPupils(
  classId: string,
  names: string[],
  ids: string[],
  lastPosition = 0,
): Omit<Student, "createdAt">[] {
  return names.map((name, i) => ({
    id: (ids[i] ??= crypto.randomUUID()),
    classId,
    name,
    position: Math.min(lastPosition + i + 1, LIMITS.position),
    note: "",
    archivedAt: null,
  }));
}
