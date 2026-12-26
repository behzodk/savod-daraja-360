/** A pasted register: one pupil per line. */
import { normalizeWord } from "@/lib/score";
import { LIMITS } from "@/lib/types";

// Zero-width characters and the byte order mark come along when copying from documents.
const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF]/g;
// "1. Ali", "2) Ali", "3 - Ali", "4\tAli", "• Ali".
const NUMBERING = /^(?:(?:\d+|[•*–—-])\s*[.):\-–—]*\s*)+/;

export interface Names {
  names: string[];
  /** Each name written more than once, as first written. */
  duplicates: string[];
  /** Names over the limit; they are reported, never cut. */
  tooLong: string[];
}

const key = (name: string) => name.split(" ").map(normalizeWord).join(" ");

export function parseNames(text: string, existing: string[] = []): Names {
  const names = text
    .split(/\r\n|\r|\n/)
    .map((line) =>
      line.replace(INVISIBLE, "").replace(/\s+/g, " ").trim().replace(NUMBERING, "").trim(),
    )
    .filter(Boolean);
  const seen = new Set(existing.map(key));
  const duplicates = new Map<string, string>();
  for (const name of names) {
    const k = key(name);
    if (seen.has(k) && !duplicates.has(k)) duplicates.set(k, name);
    seen.add(k);
  }
  return {
    names,
    duplicates: [...duplicates.values()],
    // Characters as the database counts them.
    tooLong: names.filter((n) => [...n].length > LIMITS.personName),
  };
}
