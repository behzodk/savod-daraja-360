/** Which parts of the recording belong to the places a teacher should hear. */
import { keyPlaces, type TimeRange } from "@/components/passage/useReplay";
import type { Pause, WordTiming } from "@/lib/types";

const BEFORE = 0.6;
const AFTER = 0.4;
/** A place with no time of its own is found between its neighbours, never longer than this. */
const WIDEST = 6;

/** The sound of one word; a word that was not heard is where its neighbours leave room for it. */
export function placeOf(timings: (WordTiming | null)[], word: number): TimeRange | null {
  const own = timings[word];
  if (own) return { from: Math.max(0, own.start - BEFORE), to: own.end + AFTER };
  let before: WordTiming | null = null;
  for (let i = word - 1; i >= 0 && !before; i--) before = timings[i] ?? null;
  let after: WordTiming | null = null;
  for (let i = word + 1; i < timings.length && !after; i++) after = timings[i] ?? null;
  if (!before && !after) return null;
  const from = Math.max(0, (before?.end ?? after!.start) - BEFORE);
  return { from, to: Math.min((after?.start ?? before!.end) + AFTER, from + WIDEST) };
}

/** The waits and every doubtful word, in order, overlapping parts joined. */
export function placesToHear(
  timings: (WordTiming | null)[],
  pauses: Pause[],
  words: number[],
): TimeRange[] {
  const unheard = words.flatMap((word) => (timings[word] ? [] : (placeOf(timings, word) ?? [])));
  const ranges: TimeRange[] = [];
  for (const range of [...keyPlaces(timings, pauses, words), ...unheard].sort(
    (a, b) => a.from - b.from,
  )) {
    const last = ranges.at(-1);
    if (last && range.from <= last.to) last.to = Math.max(last.to, range.to);
    else ranges.push({ ...range });
  }
  return ranges;
}
