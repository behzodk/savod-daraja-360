/** Where the class stumbled in one text, from the latest reading of each pupil. */
import { score } from "@/lib/score";
import type { Assessment, Passage, Student } from "@/lib/types";

/** Fewer readers than this is not "the class". */
export const TRACE_PUPILS = 2;
/** Letters that make a word long. */
export const LONG_WORD = 9;

export interface Trace {
  /** How many pupils have this text as their latest reading. */
  pupils: number;
  /** Word index in the text to the names of those who misread or skipped it. */
  words: Map<number, string[]>;
}

/** null when the rule is not met: the caller then shows nothing. */
export function classTrace(text: Passage, students: Student[], latest: Assessment[]): Trace | null {
  const readings = new Map(latest.map((a) => [a.studentId, a]));
  const words = new Map<number, string[]>();
  let pupils = 0;
  for (const student of students) {
    const reading = readings.get(student.id);
    // Marks are word indexes, so the body must be the very same.
    if (!reading || reading.passage.id !== text.id || reading.passage.body !== text.body) continue;
    pupils++;
    for (const { word } of score(reading).missed) {
      words.set(word, [...(words.get(word) ?? []), student.name]);
    }
  }
  return pupils >= TRACE_PUPILS ? { pupils, words } : null;
}

export const isLong = (word: string): boolean => (word.match(/\p{L}/gu)?.length ?? 0) >= LONG_WORD;
