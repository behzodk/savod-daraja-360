import type {
  Caution,
  Focus,
  FocusReason,
  MissedWord,
  Observation,
  Score,
  Speech,
  WordTiming,
} from "./types";

// ---------------------------------------------------------------- words

export interface Token {
  /** The word itself, without surrounding punctuation. */
  text: string;
  /** Punctuation to print directly before and after the word. */
  before: string;
  after: string;
  /** Zero-based paragraph number. */
  paragraph: number;
}

// Every character people type for o‘, g‘ and the tutuq belgisi.
const APOSTROPHE = "'`´‘’ʻʼʹ′";
const APOSTROPHES = new RegExp(`[${APOSTROPHE}]`, "g");
const INVISIBLE = "\\u00AD\\u200B-\\u200D\\u2060\\uFEFF";
const LETTERS = "[\\p{L}\\p{M}\\p{N}]";

// One word: letters or digits, joined by an apostrophe, a single hyphen or an invisible
// character inside the word (ma’no, asta-sekin, 5-sinf) or a separator inside a number (3,5).
// A final apostrophe belongs to the word only after o or g (tog‘); elsewhere it closes a quote.
const WORD = new RegExp(
  `${LETTERS}+(?:(?:[${APOSTROPHE}${INVISIBLE}\\-‐‑]+(?=${LETTERS})|(?<=\\p{N})[.,:](?=\\p{N}))${LETTERS}+)*(?:(?<=[oOgG])[${APOSTROPHE}])?`,
  "gu",
);
const DOUBLE_HYPHEN = /[-‐‑]{2,}/g;

/**
 * Splits a passage into the words a child reads aloud. Stored marks are indexes into this
 * list, so changing the rules would shift old results: keep the golden tests passing.
 */
export function tokenize(body: string): Token[] {
  // Typed "--" is a dash. Same length, so nothing else moves.
  const source = body.replace(DOUBLE_HYPHEN, (dash) => "—".repeat(dash.length));
  const tokens: Token[] = [];
  let end = 0;
  let paragraph = 0;
  for (const match of source.matchAll(WORD)) {
    const gap = source.slice(end, match.index);
    const previous = tokens.at(-1);
    // Punctuation after the last space opens the next word; a dash that starts a new line
    // opens a line of dialogue and also belongs to the next word.
    const split = previous
      ? gap.includes("\n")
        ? gap.lastIndexOf("\n")
        : gap.search(/\s\S*$/)
      : -1;
    if (previous) {
      previous.after = (split < 0 ? gap : gap.slice(0, split)).trimEnd();
      if (gap.includes("\n")) paragraph++;
    }
    const before = previous ? (split < 0 ? "" : gap.slice(split)) : gap;
    tokens.push({ text: match[0], before: before.trim(), after: "", paragraph });
    end = match.index + match[0].length;
  }
  const last = tokens.at(-1);
  if (last) last.after = source.slice(end).trimEnd();
  return tokens;
}

/** For comparing words: ignores case, apostrophe variant and invisible characters. */
export function normalizeWord(word: string): string {
  return word
    .normalize("NFC")
    .toLowerCase()
    .replace(new RegExp(`[${INVISIBLE}]`, "g"), "")
    .replace(APOSTROPHES, "'")
    .replace(/[‐‑]/g, "-");
}

// ---------------------------------------------------------------- score

/** The rule, exported so the result screen can state it with the same numbers. */
export const RULE = {
  /** Below this the text is too hard: words are the problem. */
  accuracyLow: 0.9,
  /** From here on the child reads this level of text without help. */
  accuracySecure: 0.95,
  comprehension: 0.7,
  /** Fewer words than this cannot show that accuracy is good. */
  minWords: 20,
  /** One event or answer is one point; fewer asked than this says too little. */
  minComprehensionPoints: 3,
  /** Reading less of the text than this makes a low comprehension result unfair. */
  finishedShare: 0.9,
  /**
   * Faster than a primary pupil reads aloud: the time or the last word is wrong. Our estimate,
   * not a norm.
   */
  maxWcpm: 180,
} as const;

/** A recording as far as the child read: nothing beyond, and no pause across an unheard word. */
export function readSpeech(speech: Speech, wordsRead: number): Speech {
  const timings = speech.timings.slice(0, wordsRead);
  return {
    ...speech,
    timings,
    repeats: speech.repeats.filter((r) => r.word < wordsRead),
    pauses: speech.pauses.filter(
      (p) => p.beforeWord < wordsRead && (p.beforeWord === 0 || timings[p.beforeWord - 1]),
    ),
  };
}

/**
 * From the first timed word, or from where an abandoned run began, to the last; `from` and `to`
 * are passage word indexes.
 */
export function speakingSpan(
  timings: (WordTiming | null)[],
  restartedFrom = Infinity,
): { seconds: number; from: number; to: number } | null {
  const timed = timings.flatMap((time, word) => (time ? [{ word, ...time }] : []));
  if (timed.length === 0) return null;
  const seconds =
    Math.max(...timed.map((t) => t.end)) - Math.min(restartedFrom, ...timed.map((t) => t.start));
  if (!(seconds > 0)) return null;
  return {
    seconds: Math.round(seconds * 100) / 100,
    from: timed[0].word,
    to: timed[timed.length - 1].word,
  };
}

/** A span stands for the reading only if it misses at most this many words at either end. */
const SPAN_SLACK = 2;

const POINTS = { full: 1, partial: 0.5, no: 0 } as const;

export function score(o: Observation): Score {
  const words = tokenize(o.passage.body);
  const wordsRead =
    o.lastWord === null || !(o.lastWord >= 0)
      ? 0
      : Math.min(Math.floor(o.lastWord) + 1, words.length);

  // One mark per word; the latest wins. Marks past the last word read are ignored.
  const marks = new Map(
    o.marks
      .filter((m) => Number.isInteger(m.word) && m.word >= 0 && m.word < wordsRead)
      .map((m) => [m.word, m]),
  );
  let selfCorrected = 0;
  const missed: MissedWord[] = [];
  for (const m of [...marks.values()].sort((a, b) => a.word - b.word)) {
    if (m.kind === "self-corrected") selfCorrected++;
    else {
      missed.push({
        word: m.word,
        text: words[m.word].text,
        kind: m.kind,
        ...(m.kind === "misread" && m.said ? { said: m.said } : {}),
      });
    }
  }
  const errors = missed.length;
  const misread = missed.filter((m) => m.kind === "misread").length;
  const correct = wordsRead - errors;
  const share = wordsRead > 0 ? correct / wordsRead : null;

  const clock = Number.isFinite(o.seconds) && o.seconds > 0 ? o.seconds : 0;
  const measured = speakingSpan(
    o.speech?.timings.slice(0, wordsRead) ?? [],
    o.speech?.restartedFrom,
  );
  const span =
    measured && measured.from <= SPAN_SLACK && measured.to >= wordsRead - 1 - SPAN_SLACK
      ? measured.seconds
      : null;
  const used = o.speech?.timeByTeacher ? clock : (span ?? clock);
  const differ = span !== null && clock > 0 && Math.abs(span - clock) > clock * 0.2;
  const timed = used > 0;

  let points = 0;
  let possible = 0;
  if (o.retell) {
    possible += o.passage.events.length;
    points += o.passage.events.filter((_, i) => o.retell?.[i]).length;
  }
  o.passage.questions.forEach((_, i) => {
    const answer = o.answers[i];
    if (!answer) return;
    possible++;
    points += POINTS[answer];
  });
  const comprehension = possible > 0 ? points / possible : null;

  const target = o.targetWcpm !== null && o.targetWcpm > 0 ? o.targetWcpm : null;
  // Plausibility is about elapsed time, so it looks at all words, not only correct ones.
  const tooFast = timed && (wordsRead * 60) / used > RULE.maxWcpm;
  const wcpm = timed && !tooFast ? (correct * 60) / used : null;
  const rateGap: Caution | null = !timed
    ? "no-time"
    : tooFast
      ? "time-implausible"
      : target === null
        ? "no-target"
        : null;
  const comprehensionGap: Caution | null =
    comprehension === null
      ? "comprehension-skipped"
      : possible < RULE.minComprehensionPoints
        ? "comprehension-too-little"
        : null;
  const unfinished = wordsRead < words.length * RULE.finishedShare;

  const cautions: Caution[] = [];
  if (wordsRead < RULE.minWords) cautions.push("too-few-words");
  if (rateGap) cautions.push(rateGap);
  if (comprehensionGap) cautions.push(comprehensionGap);
  if (unfinished) cautions.push("text-unfinished");

  const [focus, reason] = decide();
  // An impossible time means nobody listened: unmarked is not correct. Proven errors stay.
  const accuracy = tooFast && reason !== "accuracy-low" ? null : share;
  return {
    wordsInText: words.length,
    wordsRead,
    misread,
    skipped: errors - misread,
    selfCorrected,
    errors,
    correct,
    accuracy,
    wcpm,
    time: { used, clock, span, differ },
    comprehensionPoints: points,
    comprehensionPossible: possible,
    comprehension,
    focus,
    reason,
    cautions,
    missed,
  };

  function decide(): [Focus | null, FocusReason] {
    if (share === null) return [null, "nothing-read"];

    // A short reading can still prove difficulty: count the words up to the minimum as if
    // they had all been correct, and see whether accuracy is low even then.
    const counted = Math.max(wordsRead, RULE.minWords);
    if ((counted - errors) / counted < RULE.accuracyLow) return ["decoding", "accuracy-low"];
    if (tooFast) return [null, "time-implausible"];
    if (wordsRead < RULE.minWords) return [null, "too-few-words"];

    const borderline = share < RULE.accuracySecure;
    if (!rateGap && wcpm! < target!) {
      return borderline
        ? ["decoding", "accuracy-borderline-and-slow"]
        : ["fluency", "rate-below-target"];
    }
    if (!comprehensionGap && !unfinished && comprehension! < RULE.comprehension) {
      return ["comprehension", "comprehension-low"];
    }
    // The errors were measured, so they count even when pace or understanding was not.
    if (borderline) return ["decoding", "accuracy-borderline"];
    if (rateGap) return [null, rateGap];
    if (comprehensionGap) return [null, comprehensionGap];
    if (unfinished) return [null, "text-unfinished"];
    return ["independent", "all-met"];
  }
}

// ---------------------------------------------------------------- across sessions

export interface RecurringWord {
  text: string;
  /** In how many of the given results the word was missed. */
  times: number;
}

/** Words missed in at least two results, most frequent first. Pass results newest first. */
export function recurringMissedWords(observations: Observation[]): RecurringWord[] {
  const found = new Map<string, RecurringWord>();
  for (const o of observations) {
    const seen = new Set<string>();
    for (const { text } of score(o).missed) {
      const key = normalizeWord(text);
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = found.get(key);
      if (entry) entry.times++;
      else found.set(key, { text, times: 1 });
    }
  }
  return [...found.values()].filter((w) => w.times > 1).sort((a, b) => b.times - a.times);
}
