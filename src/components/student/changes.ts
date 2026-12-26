/** What two readings of one pupil may be compared by, and nothing more. */
import { readSpeech, score, speakingSpan } from "@/lib/score";
import type { Assessment } from "@/lib/types";

/** Ids of the pair to start with: the newest two of one text, else simply the newest two. */
export function defaultPair(newestFirst: Assessment[]): [string, string] | null {
  if (newestFirst.length < 2) return null;
  for (const [i, later] of newestFirst.entries()) {
    const earlier = newestFirst.slice(i + 1).find((a) => a.passage.body === later.passage.body);
    if (earlier) return [earlier.id, later.id];
  }
  return [newestFirst[1].id, newestFirst[0].id];
}

export const implausible = (a: Assessment) => score(a).cautions.includes("time-implausible");

/** The measured rhythm can be replayed: there is one, and its time can be believed. */
export function rhythmOf(a: Assessment) {
  if (implausible(a) || !a.speech) return undefined;
  const speech = readSpeech(a.speech, score(a).wordsRead);
  return speakingSpan(speech.timings) ? speech : undefined;
}

/**
 * Marked words of two readings of the same text. A word counts as "not marked this time" only
 * if the later reading reached it, and somebody can have listened to it.
 */
export function changes(earlier: Assessment, later: Assessment) {
  const before = score(earlier);
  const after = score(later);
  const marked = new Set(after.missed.map((m) => m.word));
  const was = new Set(before.missed.map((m) => m.word));
  return {
    gone: implausible(later)
      ? []
      : before.missed.filter((m) => !marked.has(m.word) && m.word < after.wordsRead),
    still: after.missed.filter((m) => was.has(m.word)),
    // Never hidden, so that growth is not flattered.
    only: after.missed.filter((m) => !was.has(m.word)),
  };
}
