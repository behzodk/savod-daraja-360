/** The insight sentences of design-v3.md section 4: one fact each, tied to its words. */
import { splitSaid, type Lens } from "@/components/passage/letters";
import { formatNumber, formatRate } from "@/lib/format";
import { readSpeech, score, tokenize } from "@/lib/score";
import { readingInsights, type ErrorKind, type ErrorPattern } from "@/lib/timing";
import type { Lang, Observation, ProposedMark, Repeat, WordTiming } from "@/lib/types";

export type InsightKind =
  | "ending-changed"
  | "ending-dropped"
  | "middle-dropped"
  | "different-word"
  | "letter-pair"
  | "waits-before-long"
  | "longest-wait"
  | "slowing-down"
  | "speeding-up"
  | "repeats"
  | "slow-words"
  | "self-correction"
  | "text-not-reasons"
  | "no-waits"
  | "clock-differs";

export interface Insight {
  id: string;
  kind: InsightKind;
  words: number[];
  /** Uzbek, English. */
  text: [string, string];
  teacherOnly?: boolean;
}

export const INSIGHT_LENS: Record<InsightKind, Lens> = {
  "ending-changed": "words",
  "ending-dropped": "words",
  "middle-dropped": "words",
  "different-word": "words",
  "letter-pair": "words",
  "waits-before-long": "rhythm",
  "longest-wait": "rhythm",
  "slowing-down": "rhythm",
  "speeding-up": "rhythm",
  repeats: "rhythm",
  "slow-words": "rhythm",
  "self-correction": "words",
  "text-not-reasons": "meaning",
  "no-waits": "rhythm",
  "clock-differs": "rhythm",
};

export const LIMIT = {
  examples: 2,
  longWord: 9,
  wordsForPace: 30,
  paceChange: 0.2,
  slowWordLetters: 4,
} as const;

const letters = (word: string) => word.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
const unique = (values: number[]) => [...new Set(values)].sort((a, b) => a - b);

/** A silence at least this long rules out "read without long stops". */
const QUIET_SECONDS = 2;

/** The longest silence between anything timed, repeats included; a restart is not looked into. */
function longestSilence(timings: (WordTiming | null)[], repeats: Repeat[]): number {
  const heard = [...timings, ...repeats]
    .flatMap((t) => (t && t.start !== null && t.end !== null ? [[t.start, t.end]] : []))
    .sort((a, b) => a[0] - b[0]);
  let until = heard[0]?.[1] ?? 0;
  let longest = 0;
  for (const [start, end] of heard) {
    longest = Math.max(longest, start - until);
    until = Math.max(until, end);
  }
  return longest;
}

/** Confirmed marks, and timings, waits and repeats that fall inside what was read. */
function evidence(o: Observation) {
  const tokens = tokenize(o.passage.body);
  const result = score(o);
  const read = result.wordsRead;
  const marks = o.marks.filter((m) => m.word >= 0 && m.word < read);
  const misreads = marks.filter((m): m is typeof m & ProposedMark => m.kind === "misread");
  const speech = o.speech && readSpeech(o.speech, read);
  const timings = speech?.timings ?? [];
  const pauses = speech?.pauses ?? [];
  const repeats = speech?.repeats ?? [];
  const facts = readingInsights(
    tokens.slice(0, read),
    timings,
    repeats,
    pauses,
    misreads,
    speech?.restartedFrom,
  );
  return { tokens, result, read, marks, timings, pauses, repeats, facts };
}

export interface Pattern {
  kind: Extract<
    ErrorKind,
    "ending-changed" | "ending-dropped" | "middle-dropped" | "different-word"
  >;
  examples: { word: number; said: string; text: string }[];
  misreads: number;
}

const PATTERN_KINDS = ["ending-changed", "ending-dropped", "middle-dropped"] as const;

/** The habit that gets a PatternCard: the most frequent of the first three kinds. */
export function patternOf(o: Observation): Pattern | null {
  const { tokens, facts } = evidence(o);
  for (const kind of PATTERN_KINDS) {
    const found = facts.errorPattern.find((p) => p.kind === kind);
    if (found) {
      return {
        kind,
        misreads: found.misreads,
        examples: found.examples.map((e) => ({ ...e, text: tokens[e.word].text })),
      };
    }
  }
  return null;
}

/** Longest common end of what is left after the shared start: for a lost middle. */
export function lostMiddle(word: string, said: string) {
  const split = splitSaid(word, said);
  let tail = 0;
  while (
    tail < Math.min(split.expected.length, split.said.length) &&
    split.expected.at(-1 - tail) === split.said.at(-1 - tail)
  ) {
    tail++;
  }
  return {
    start: split.shared,
    lost: split.expected.slice(0, split.expected.length - tail),
    end: split.expected.slice(split.expected.length - tail),
  };
}

type Row = Omit<Insight, "id">;

const LETTERS = {
  "o‘/u/o": ["“o‘”, “u” va “o”", "“o‘”, “u” and “o”"],
  "q/k": ["“q” va “k”", "“q” and “k”"],
  "x/h": ["“x” va “h”", "“x” and “h”"],
  "g‘/g": ["“g‘” va “g”", "“g‘” and “g”"],
} as const;

function patternRow(p: ErrorPattern): Row {
  const n = p.examples.length;
  const m = p.misreads;
  const words = p.examples.map((e) => e.word);
  const row = (kind: InsightKind, uz: string, en: string): Row => ({
    kind,
    words,
    text: [uz, en],
  });
  switch (p.kind) {
    case "ending-changed":
      return row(
        p.kind,
        `So‘zning boshini to‘g‘ri o‘qiydi, qo‘shimchasini o‘zgartiradi: ${m} ta xatodan ${n} tasi shunday.`,
        `Reads the start of the word and changes the ending: ${n} of ${m} misread words.`,
      );
    case "ending-dropped":
      return row(
        p.kind,
        `So‘zning oxirini tashlab ketadi: ${m} ta xatodan ${n} tasi shunday.`,
        `Drops the end of the word: ${n} of ${m} misread words.`,
      );
    case "middle-dropped":
      return row(
        p.kind,
        `So‘zning o‘rtasini tashlab ketadi: ${m} ta xatodan ${n} tasi shunday.`,
        `Drops the middle of the word: ${n} of ${m} misread words.`,
      );
    case "different-word":
      return row(
        p.kind,
        `O‘xshamagan boshqa so‘z aytadi: ${m} ta xatodan ${n} tasi shunday.`,
        `Says a quite different word: ${n} of ${m} misread words.`,
      );
    default: {
      const [uz, en] = LETTERS[p.kind];
      return row(
        "letter-pair",
        `${uz} harflari ${n} ta so‘zda almashgan.`,
        `The letters ${en} were swapped in ${n} words.`,
      );
    }
  }
}

const ERROR_ORDER: ErrorKind[] = [
  "ending-changed",
  "ending-dropped",
  "middle-dropped",
  "different-word",
  "o‘/u/o",
  "q/k",
  "x/h",
  "g‘/g",
];

/** Every insight this reading supports, in the order they are to be shown. */
export function selectInsights(o: Observation, clockSeconds = o.seconds): Insight[] {
  const { tokens, result, read, marks, timings, pauses, repeats, facts } = evidence(o);
  const rows: Row[] = [];
  const add = (kind: InsightKind, words: number[], uz: string, en: string) =>
    rows.push({ kind, words, text: [uz, en] });
  const num = (value: number, lang: Lang) => formatNumber(value, lang);
  const quoted = (words: number[]) => words.map((w) => `“${tokens[w].text}”`).join(", ");

  rows.push(
    ...[...facts.errorPattern]
      .filter((p) => p.examples.length >= LIMIT.examples)
      .sort((a, b) => ERROR_ORDER.indexOf(a.kind) - ERROR_ORDER.indexOf(b.kind))
      .map(patternRow),
  );

  const timed = o.speech !== undefined && facts.span !== null;
  // What is said of the reading as a whole needs a recording of the whole of it, and of one go:
  // after a second start, counts and "the longest" would leave the first try out.
  const restarted = o.speech?.restartedFrom !== undefined;
  const whole = timed && result.time.span !== null && !restarted;
  const silence = longestSilence(timings, repeats);
  if (timed) {
    const long = pauses.filter((p) => letters(tokens[p.beforeWord].text) >= LIMIT.longWord);
    const longShare = tokens.slice(0, read).filter((t) => letters(t.text) >= LIMIT.longWord).length;
    // A longer silence than any reported stop may hide a word the service did not return.
    const stopsKnown = whole && silence <= Math.max(0, ...pauses.map((p) => p.seconds)) + 0.01;
    const beforeLong =
      stopsKnown &&
      pauses.length >= 2 &&
      long.length * 2 >= pauses.length &&
      // long / waits >= 2 * longWords / read, in whole numbers.
      long.length * read >= 2 * longShare * pauses.length;
    if (beforeLong) {
      add(
        "waits-before-long",
        unique(long.map((p) => p.beforeWord)),
        `${pauses.length} marta to‘xtadi, shundan ${long.length} tasi uzun so‘z oldida.`,
        `Stopped ${pauses.length} times, ${long.length} of them before a long word.`,
      );
    } else if (stopsKnown && pauses.length > 0) {
      const [{ beforeWord, seconds }] = facts.longestPauses;
      // Stops that read the same to the tenth are all the longest: none is singled out.
      const equal = unique(
        pauses.filter((p) => num(p.seconds, "en") === num(seconds, "en")).map((p) => p.beforeWord),
      );
      if (equal.length > 1) {
        add(
          "longest-wait",
          equal,
          `Eng uzun to‘xtashlar ${quoted(equal)} so‘zlari oldida: har biri ${num(seconds, "uz")} soniya.`,
          `The longest stops, ${num(seconds, "en")} seconds each, were before ${quoted(equal)}.`,
        );
      } else {
        add(
          "longest-wait",
          [beforeWord],
          `Eng uzun to‘xtash “${tokens[beforeWord].text}” so‘zi oldida: ${num(seconds, "uz")} soniya.`,
          `The longest stop was before “${tokens[beforeWord].text}”: ${num(seconds, "en")} seconds.`,
        );
      }
    }

    const rates = facts.thirds?.map((t) => t.wordsPerMinute);
    if (whole && read >= LIMIT.wordsForPace && rates && rates.every((r) => r !== null)) {
      const [first, , last] = rates as number[];
      const [a, b] = [formatRate(first), formatRate(last)];
      const { from, to } = facts.thirds![2];
      const lastThird = Array.from({ length: to - from + 1 }, (_, i) => from + i);
      // Exactly the limit counts, whatever floating point makes of it.
      if (last - first * (1 - LIMIT.paceChange) <= 1e-9) {
        add(
          "slowing-down",
          lastThird,
          `Matn oxiriga borib sekinlashdi: boshida bir daqiqada ${a}, oxirida ${b} so‘z.`,
          `Slowed towards the end: ${a} words a minute at the start, ${b} at the end.`,
        );
      } else if (first * (1 + LIMIT.paceChange) - last <= 1e-9) {
        add(
          "speeding-up",
          lastThird,
          `Boshida ehtiyotkor, keyin tezlashdi: bir daqiqada ${a}, keyin ${b} so‘z.`,
          `Started slowly, then sped up: ${a} words a minute, then ${b}.`,
        );
      }
    }

    const repeated = unique(repeats.map((r) => r.word));
    if (repeated.length >= 2 && !restarted) {
      add(
        "repeats",
        repeated,
        `${repeated.length} ta so‘zni qaytarib o‘qidi. Bu xato hisoblanmaydi.`,
        `Went back over ${repeated.length} words. This is not counted as an error.`,
      );
    }

    const slow = facts.slowest
      .map((s) => s.word)
      .filter((w) => letters(tokens[w].text) >= LIMIT.slowWordLetters);
    if (slow.length > 0 && !restarted) {
      add(
        "slow-words",
        slow,
        `Cho‘zib o‘qilgan so‘zlar: ${quoted(slow)}.`,
        `Words that were drawn out: ${quoted(slow)}.`,
      );
    }
  }

  const corrected = marks.filter((m) => m.kind === "self-corrected").map((m) => m.word);
  if (corrected.length > 0) {
    add(
      "self-correction",
      corrected,
      `${corrected.length} ta xatosini o‘zi sezib tuzatdi.`,
      `Noticed and corrected ${corrected.length} of their own errors.`,
    );
  }

  const asked = o.passage.questions.map((q, i) => ({ kind: q.kind, answer: o.answers[i] }));
  const literal = asked.filter((q) => q.kind === "literal");
  if (
    literal.length > 0 &&
    literal.every((q) => q.answer === "full") &&
    asked.some((q) => q.kind === "inference" && q.answer === "no")
  ) {
    add(
      "text-not-reasons",
      [],
      "Matnda yozilganini aytdi, “nega?” degan savolga javob bermadi.",
      "Answered what the text says, but not the “why” question.",
    );
  }

  const quiet =
    whole && Boolean(timings[0] && timings[read - 1]) && silence < QUIET_SECONDS && !pauses.length;
  if (quiet && read >= LIMIT.wordsForPace) {
    add("no-waits", [], "Uzoq to‘xtamasdan o‘qidi.", "Read without long stops.");
  }

  // With the teacher's own time, the pace is the clock's and there is nothing to report.
  const time = score({ ...o, seconds: clockSeconds }).time;
  if (!o.speech?.timeByTeacher && time.differ && result.wordsRead > 0) {
    const [c, s] = [time.clock, time.span!];
    rows.push({
      kind: "clock-differs",
      words: [],
      teacherOnly: true,
      text: [
        `Soat ${num(c, "uz")} soniyani, yozuv ${num(s, "uz")} soniyani ko‘rsatdi. Sur’at yozuv bo‘yicha hisoblandi.`,
        `The clock shows ${num(c, "en")} seconds and the recording ${num(s, "en")}. The pace uses the recording.`,
      ],
    });
  }

  return rows.map((row, i) => ({ id: `${row.kind}-${i}`, ...row }));
}
