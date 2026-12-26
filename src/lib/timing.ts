/** What a recording shows about how a passage was read: pure facts from the heard words. */
import { align, distance, type Said } from "./align";
import { normalizeWord, RULE, speakingSpan, type Token } from "./score";
import type { HeardWord } from "./speech";
import {
  LIMITS,
  type Pause,
  type ProposedMark,
  type Repeat,
  type Speech,
  type WordTiming,
} from "./types";

export interface ReadingAlignment {
  marks: ProposedMark[];
  lastWord: number | null;
  /** One entry per passage word; null when the word was not heard or has no trustworthy time. */
  timings: (WordTiming | null)[];
  repeats: Repeat[];
  pauses: Pause[];
  /** See `Speech.restartedFrom`. */
  restartedFrom?: number;
}

/** A pause is longer than this, and longer than this many of the reader's own word rhythms. */
const PAUSE = { minSeconds: 0.8, maxSeconds: 3, rhythms: 2.5, afterSentence: 1.5 } as const;

/** This many words of the passage in a row, said before the reading proper, were a first try. */
const ABANDONED_RUN = 3;

const isTime = (t: number | null): t is number => t !== null && Number.isFinite(t) && t >= 0;

/** Times that are missing, backwards or out of order with a neighbour become null. */
function trusted(heard: HeardWord[]): (WordTiming | null)[] {
  const own = heard.map(({ start, end }) =>
    isTime(start) && isTime(end) && start <= end ? { start, end } : null,
  );
  return own.map((time, i) => {
    if (!time) return null;
    const before = own[i - 1];
    const after = own[i + 1];
    const disordered = (before && time.start < before.start) || (after && time.start > after.start);
    return disordered ? null : time;
  });
}

/** A word is slow only if it stands well apart from the reader's own pace, and lasted a while. */
const SLOW = { medians: 1.8, minSeconds: 0.8 } as const;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const hundredths = (seconds: number) => Math.round(seconds * 100) / 100;

/**
 * When an abandoned run through the passage began: words in a row of the passage, heard before
 * the first word of the reading that was compared. Other talk before reading does not count.
 */
function abandonedRun(
  said: Said[],
  passage: string[],
  times: (WordTiming | null)[],
  first: number,
): number | undefined {
  const before = said.filter((s) => s.heard < first);
  for (let at = 0; at + ABANDONED_RUN <= before.length; at++) {
    const run = before.slice(at, at + ABANDONED_RUN);
    if (passage.some((_, p) => run.every((s, k) => s.key === passage[p + k]))) {
      const time = run.map((s) => times[s.heard]).find(Boolean);
      if (time) return time.start;
    }
  }
  return undefined;
}

export function alignReading(tokens: Token[], heard: HeardWord[]): ReadingAlignment {
  const { marks, lastWord, said, passage } = align(
    tokens,
    heard.map((w) => w.text),
  );
  const nothing = tokens.map(() => null);
  if (lastWord === null) return { marks, lastWord, timings: nothing, repeats: [], pauses: [] };

  const times = trusted(heard);
  const timings = tokens.map((_, token) => {
    const own = said.filter((s) => s.token === token).map((s) => times[s.heard]);
    if (own.length === 0 || own.some((t) => !t)) return null;
    return {
      start: Math.min(...own.map((t) => t!.start)),
      end: Math.max(...own.map((t) => t!.end)),
    };
  });

  const repeats: Repeat[] = [];
  /** The word the heard word just before repeated: going back over a phrase goes on from it. */
  let repeated: number | null = null;
  said.forEach((item, at) => {
    const previous = repeated;
    repeated = null;
    if (item.token !== null) return;
    const next = said.slice(at + 1).find((s) => s.token !== null);
    const earlier = said
      .slice(0, at)
      .filter((s) => s.token !== null)
      .slice(-3)
      .reverse();
    const onward =
      previous === null ? undefined : said.find((s) => s.token !== null && s.token > previous);
    const same = [onward, next, ...earlier].find((s) => s && s.key === item.key);
    const falseStart = !same && next && item.key.length > 1 && next.expected!.startsWith(item.key);
    const target = same ?? (falseStart ? next : undefined);
    if (!target) return;
    repeated = target.token;
    repeats.push({
      word: target.token!,
      said: falseStart ? `${item.text}-` : item.text,
      start: times[item.heard]?.start ?? null,
      end: times[item.heard]?.end ?? null,
    });
  });

  // Silence is measured between what was actually heard, repeats included.
  const assigned = said.filter((s) => s.token !== null);
  const first = assigned[0].heard;
  const last = assigned[assigned.length - 1].heard;
  const spoken = [...new Set(said.map((s) => s.heard))].filter((h) => h >= first && h <= last);
  const gaps: { gap: number; rhythm: number; heard: number }[] = [];
  for (let k = 1; k < spoken.length; k++) {
    const before = times[spoken[k - 1]];
    const after = times[spoken[k]];
    if (!before || !after || after.start < before.end) continue;
    gaps.push({ gap: after.start - before.end, rhythm: after.end - before.end, heard: spoken[k] });
  }
  const usual = gaps.length ? PAUSE.rhythms * median(gaps.map((g) => g.rhythm)) : 0;
  // A very slow reader's own rhythm must not hide silences anyone would call a stop.
  const threshold = Math.min(PAUSE.maxSeconds, Math.max(PAUSE.minSeconds, usual));
  const pauses = gaps.flatMap(({ gap, heard: h }) => {
    const beforeWord = assigned.find((s) => s.heard >= h)!.token!;
    // Words the service did not return took some of this silence, or all of it.
    const previous = assigned.filter((s) => s.heard < h).at(-1);
    if (previous && beforeWord - previous.token! > 1) return [];
    const sentenceEnd = /[.!?…]/.test(tokens[beforeWord - 1]?.after ?? "");
    const limit = sentenceEnd ? threshold * PAUSE.afterSentence : threshold;
    return gap > limit ? [{ beforeWord, seconds: hundredths(gap) }] : [];
  });

  const restartedFrom = abandonedRun(said, passage, times, first);
  const startedAt = Math.min(...timings.flatMap((t) => (t ? [t.start] : [])));
  return {
    marks,
    lastWord,
    timings,
    repeats,
    pauses,
    ...(restartedFrom !== undefined && restartedFrom < startedAt && { restartedFrom }),
  };
}

/** What is kept with the result: rhythm only, never the words heard. */
export function speechOf(model: string, reading: ReadingAlignment): Speech | undefined {
  if (!reading.timings.some(Boolean)) return undefined;
  return {
    model,
    timings: reading.timings,
    repeats: reading.repeats.slice(0, LIMITS.speechEntries),
    pauses: reading.pauses.slice(0, LIMITS.speechEntries),
    ...(reading.restartedFrom !== undefined && { restartedFrom: reading.restartedFrom }),
  };
}

// ---------------------------------------------------------------- insights

export type ErrorKind =
  | "ending-changed"
  | "ending-dropped"
  | "middle-dropped"
  | "different-word"
  | "o‘/u/o"
  | "q/k"
  | "x/h"
  | "g‘/g";

export interface ErrorPattern {
  kind: ErrorKind;
  examples: { word: number; said: string }[];
  /** All misreads with a said word, so that "3 of 4" can be stated. */
  misreads: number;
}

export interface ReadingInsights {
  /** First to last timed word. */
  span: { seconds: number; from: number; to: number } | null;
  /** Timed words over the span; null when faster than anyone can read. */
  wordsPerMinute: number | null;
  /**
   * The same for each third of the text; a third with a word missing has no pace. null after a
   * second start.
   */
  thirds: { from: number; to: number; wordsPerMinute: number | null }[] | null;
  /** Up to 3, longest first; `beforeWord` is the word that followed. */
  longestPauses: Pause[];
  /** Up to 3 words of 3 letters or more that were clearly drawn out, slowest first. */
  slowest: { word: number; seconds: number; secondsPerLetter: number }[];
  repeats: Repeat[];
  /** Kinds with at least 2 examples, most examples first. */
  errorPattern: ErrorPattern[];
}

// Written as normalizeWord leaves them: o' and g' with a plain apostrophe.
const CONFUSIONS: [ErrorKind, RegExp, string][] = [
  ["o‘/u/o", /o'|u/g, "o"],
  ["q/k", /q/g, "k"],
  ["x/h", /x/g, "h"],
  ["g‘/g", /g'/g, "g"],
];

const VOWEL = /^[aeiou]$/;

/** How the word said differs from the word written; null when it cannot be named truthfully. */
function errorKind(written: string, said: string): ErrorKind | null {
  const word = normalizeWord(written);
  const heard = normalizeWord(said);
  for (const [kind, letters, one] of CONFUSIONS) {
    if (word.replace(letters, one) === heard.replace(letters, one)) return kind;
  }
  const short = Math.min(word.length, heard.length);
  let stem = 0;
  while (stem < short && word[stem] === heard[stem]) stem++;
  let tail = 0;
  while (tail < short - stem && word.at(-1 - tail) === heard.at(-1 - tail)) tail++;
  const shorter = heard.length < word.length;
  if (shorter && stem === heard.length) return "ending-dropped";
  // Both the start and the end are there: ketayotganda said as ketganda.
  if (shorter && stem >= 2 && tail >= 2 && stem + tail === heard.length) return "middle-dropped";
  // One letter for another inside the word (kitobni, kitabni) is not a change of ending.
  if (word.length === heard.length && stem + tail === word.length - 1) {
    if (tail >= 2 || (VOWEL.test(word[stem]) && VOWEL.test(heard[stem]))) return null;
  }
  // Uzbek adds grammar to the end of a root: the same root with another ending.
  if (stem >= 3 && (stem === word.length || (stem >= word.length / 2 && tail <= 2))) {
    return "ending-changed";
  }
  const longest = Math.max(word.length, heard.length);
  return distance(word, heard) > longest / 2 ? "different-word" : null;
}

function errorPattern(tokens: Token[], marks: ProposedMark[]): ErrorPattern[] {
  const misreads = marks.flatMap((m) =>
    m.kind === "misread" && m.said && tokens[m.word] ? [{ word: m.word, said: m.said }] : [],
  );
  const kinds = new Map<ErrorKind, ErrorPattern["examples"]>();
  for (const example of misreads) {
    const kind = errorKind(tokens[example.word].text, example.said);
    if (!kind) continue;
    kinds.set(kind, [...(kinds.get(kind) ?? []), example]);
  }
  return [...kinds]
    .filter(([, examples]) => examples.length > 1)
    .map(([kind, examples]) => ({ kind, examples, misreads: misreads.length }))
    .sort((a, b) => b.examples.length - a.examples.length);
}

const pace = (words: number, seconds: number) => {
  const rate = (words * 60) / seconds;
  return seconds > 0 && rate <= RULE.maxWcpm ? rate : null;
};

export function readingInsights(
  tokens: Token[],
  timings: (WordTiming | null)[],
  repeats: Repeat[],
  pauses: Pause[],
  marks: ProposedMark[],
  restartedFrom?: number,
): ReadingInsights {
  const timed = timings.flatMap((time, word) => (time ? [{ word, ...time }] : []));
  const span = speakingSpan(timings, restartedFrom);

  const size = tokens.length / 3;
  // After a second start the early words are practised ones: thirds would not compare.
  const thirds =
    span && restartedFrom === undefined
      ? [0, 1, 2].map((n) => {
          const from = Math.round(n * size);
          const to = Math.round((n + 1) * size) - 1;
          const own = timed.filter((t) => t.word >= from && t.word <= to);
          // A word missing from a third leaves its time unexplained.
          // So does a word gone back over: its time would pass for slow reading.
          const complete =
            own.length === to - from + 1 &&
            own.length > 2 &&
            !repeats.some((r) => r.word >= from && r.word <= to);
          const wordsPerMinute = complete ? pace(own.length, own.at(-1)!.end - own[0].start) : null;
          return { from, to, wordsPerMinute };
        })
      : null;

  const paced = timed.flatMap(({ word, start, end }) => {
    const letters = tokens[word].text.match(/[\p{L}\p{N}]/gu)!.length;
    const seconds = end - start;
    return letters > 2 && seconds > 0
      ? [{ word, seconds: hundredths(seconds), secondsPerLetter: seconds / letters }]
      : [];
  });
  const usual = paced.length ? median(paced.map((w) => w.secondsPerLetter)) : 0;
  const slowest = paced
    .filter((w) => w.seconds >= SLOW.minSeconds && w.secondsPerLetter >= SLOW.medians * usual)
    .sort((a, b) => b.secondsPerLetter - a.secondsPerLetter)
    .slice(0, 3);

  return {
    span,
    wordsPerMinute: span ? pace(timed.length, span.seconds) : null,
    thirds,
    longestPauses: [...pauses].sort((a, b) => b.seconds - a.seconds).slice(0, 3),
    slowest,
    repeats,
    errorPattern: errorPattern(tokens, marks),
  };
}
