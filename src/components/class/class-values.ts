/** What the class form accepts, checked against the same limits as the database. */
import { RULE } from "@/lib/score";
import { LIMITS, type Grade } from "@/lib/types";

/** Numbers to start with, chosen by us. Not an official norm, and the hint says so. */
export const STARTING_TARGET: Record<Grade, number> = { 1: 30, 2: 50, 3: 65, 4: 80 };

export interface ClassValues {
  name: string;
  grade: Grade | null;
  /** As typed; empty means smoothness is not judged. */
  target: string;
}

export type ClassError = "name" | "grade" | "target";

export function parseTarget(text: string): number | null | "bad" {
  const value = text.trim();
  if (!value) return null;
  const n = /^\d+$/.test(value) ? Number(value) : NaN;
  return n >= 1 && n <= RULE.maxWcpm ? n : "bad";
}

export function classErrors(values: ClassValues): ClassError[] {
  const name = values.name.trim();
  const errors: ClassError[] = [];
  if (!name || [...name].length > LIMITS.className) errors.push("name");
  if (!values.grade) errors.push("grade");
  if (parseTarget(values.target) === "bad") errors.push("target");
  return errors;
}

/** Whether the form of a saved class holds something that is not saved. */
export const classChanged = (
  saved: { name: string; grade: number; targetWcpm: number | null },
  values: ClassValues,
): boolean =>
  values.name.trim() !== saved.name ||
  values.grade !== saved.grade ||
  values.target.trim() !== String(saved.targetWcpm ?? "");
