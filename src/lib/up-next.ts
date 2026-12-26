/** Whom to listen to next (design.md section 1). The intervals are our schedule, not a norm. */
import { score } from "./score";
import type { Assessment, Student } from "./types";

export const UP_NEXT = { size: 5, focusDays: 14, independentDays: 42 } as const;

const DAY = 24 * 60 * 60 * 1000;
/** Asia/Tashkent is UTC+5 all year. */
const OFFSET = 5 * 60 * 60 * 1000;

/** Calendar days in Tashkent, so "yesterday evening" is one day ago. */
const dayNumber = (at: string | Date) => Math.floor((new Date(at).getTime() + OFFSET) / DAY);

/** "2026-12-25" in Tashkent. */
export const tashkentDay = (at: Date): string =>
  new Date(at.getTime() + OFFSET).toISOString().slice(0, 10);

export interface UpNextEntry {
  student: Student;
  /** null: never heard. */
  days: number | null;
}

const byRegister = (a: Student, b: Student) =>
  a.position - b.position || a.name.localeCompare(b.name);

const interval = (a: Assessment) =>
  score(a).focus === "independent" ? UP_NEXT.independentDays : UP_NEXT.focusDays;

/** `latest` is the newest result of each pupil. Archived pupils and `away` ids are left out. */
export function upNext(
  students: Student[],
  latest: Assessment[],
  now: Date,
  away: ReadonlySet<string> = new Set(),
): UpNextEntry[] {
  const results = new Map(latest.map((a) => [a.studentId, a]));
  const never: UpNextEntry[] = [];
  const focus: (UpNextEntry & { days: number })[] = [];
  const independent: (UpNextEntry & { days: number })[] = [];
  for (const student of [...students].sort(byRegister)) {
    if (student.archivedAt || away.has(student.id)) continue;
    const result = results.get(student.id);
    if (!result) {
      never.push({ student, days: null });
      continue;
    }
    const days = dayNumber(now) - dayNumber(result.assessedAt);
    const wait = interval(result);
    if (days < wait) continue;
    (wait === UP_NEXT.independentDays ? independent : focus).push({ student, days });
  }
  const oldest = (a: { days: number }, b: { days: number }) => b.days - a.days;
  return [...never, ...focus.sort(oldest), ...independent.sort(oldest)].slice(0, UP_NEXT.size);
}

/** The first day a pupil who has been heard is due again, or null when nobody has been. */
export function nextTurn(students: Student[], latest: Assessment[]): Date | null {
  const present = new Set(students.filter((s) => !s.archivedAt).map((s) => s.id));
  const days = latest
    .filter((a) => present.has(a.studentId))
    .map((a) => dayNumber(a.assessedAt) + interval(a));
  // Midnight in Tashkent of that day.
  return days.length ? new Date(Math.min(...days) * DAY - OFFSET) : null;
}

/** Nobody is left to hear only because the pupils who are due are away today. */
export const dueAreAway = (
  students: Student[],
  latest: Assessment[],
  now: Date,
  away: ReadonlySet<string>,
): boolean =>
  upNext(students, latest, now, away).length === 0 && upNext(students, latest, now).length > 0;
