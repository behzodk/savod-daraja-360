/** Words that several pupils missed in their latest readings. */
import { practiceWords } from "@/lib/practice";
import { normalizeWord, score } from "@/lib/score";
import type { Assessment, Student } from "@/lib/types";

export const CLASS_WORDS = { pupils: 2, words: 6 } as const;

export interface ClassWordMiss {
  studentId: string;
  name: string;
  /** Index of the word in this pupil's own passage. */
  word: number;
  kind: "misread" | "skipped";
  said?: string;
}

export interface ClassWord {
  /** The normalised word. */
  key: string;
  text: string;
  pupils: ClassWordMiss[];
}

/** `latest` holds one reading per pupil; pupils not in `students` (archived) are left out. */
export function classWords(students: Student[], latest: Assessment[]): ClassWord[] {
  const readings = new Map(latest.map((a) => [a.studentId, a]));
  const found = new Map<string, ClassWord>();
  for (const student of students) {
    const reading = readings.get(student.id);
    if (!reading) continue;
    for (const missed of score(reading).missed) {
      const key = normalizeWord(missed.text);
      let entry = found.get(key);
      if (!entry) {
        entry = { key, text: practiceWords(reading.passage, [missed])[0], pupils: [] };
        found.set(key, entry);
      }
      // The same word missed twice in one text still counts that pupil once.
      if (entry.pupils.some((p) => p.studentId === student.id)) continue;
      entry.pupils.push({
        studentId: student.id,
        name: student.name,
        word: missed.word,
        kind: missed.kind,
        ...(missed.said ? { said: missed.said } : {}),
      });
    }
  }
  return [...found.values()]
    .filter((w) => w.pupils.length >= CLASS_WORDS.pupils)
    .sort((a, b) => b.pupils.length - a.pupils.length)
    .slice(0, CLASS_WORDS.words);
}
