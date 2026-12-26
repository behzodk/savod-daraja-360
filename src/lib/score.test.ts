import { describe, expect, it } from "vitest";
import { normalizeWord, recurringMissedWords, score, tokenize } from "./score";
import type { Mark, MarkKind, Observation } from "./types";

const texts = (body: string) => tokenize(body).map((t) => t.text);

const body = (n: number) => `${Array.from({ length: n }, (_, i) => `so‘z${i}`).join(" ")}.`;
const marks = (n: number, kind: MarkKind = "misread"): Mark[] =>
  Array.from({ length: n }, (_, word) => ({ word, kind }));

/** 100 words in 60 s, everything right, target 60. */
function reading(change: Partial<Observation> = {}, words = 100): Observation {
  return {
    passage: {
      id: "t",
      title: "T",
      grade: 3,
      body: body(words),
      events: ["a", "b", "c", "d"],
      questions: [
        { ask: "1", answer: "1", kind: "literal" },
        { ask: "2", answer: "2", kind: "inference" },
      ],
    },
    seconds: 60,
    lastWord: words - 1,
    marks: [],
    retell: [true, true, true, true],
    answers: ["full", "full"],
    targetWcpm: 60,
    ...change,
  };
}
const verdict = (change: Partial<Observation> = {}, words?: number) => {
  const { focus, reason } = score(reading(change, words));
  return [focus, reason];
};

describe("tokenize", () => {
  it("keeps every apostrophe variant inside the word", () => {
    for (const a of ["'", "`", "‘", "’", "ʻ", "ʼ", "´"]) {
      expect(texts(`O${a}g${a}il ma${a}no tog${a}, bog${a}.`)).toEqual([
        `O${a}g${a}il`,
        `ma${a}no`,
        `tog${a}`,
        `bog${a}`,
      ]);
    }
  });

  it("treats closing quotes as punctuation", () => {
    expect(texts("‘Kitob’ va 'daftar' “non” «suv»")).toEqual([
      "Kitob",
      "va",
      "daftar",
      "non",
      "suv",
    ]);
  });

  it("splits on dashes but not on hyphens", () => {
    expect(texts("Asta-sekin yurdi — charchadi. Keldi—ketdi -- 5-sinf - ha")).toEqual([
      "Asta-sekin",
      "yurdi",
      "charchadi",
      "Keldi",
      "ketdi",
      "5-sinf",
      "ha",
    ]);
    expect(texts("bir--ikki")).toEqual(["bir", "ikki"]);
  });

  it("splits where a space is missing and keeps numbers whole", () => {
    expect(texts("olma,nok.Uzum…anor 3,5 kg 12:30 da")).toEqual([
      "olma",
      "nok",
      "Uzum",
      "anor",
      "3,5",
      "kg",
      "12:30",
      "da",
    ]);
  });

  it("returns punctuation and paragraphs for display", () => {
    expect(tokenize("U dedi: “Kel!”\n\n— Xo‘p, — dedi u.")).toEqual([
      { text: "U", before: "", after: "", paragraph: 0 },
      { text: "dedi", before: "", after: ":", paragraph: 0 },
      { text: "Kel", before: "“", after: "!”", paragraph: 0 },
      { text: "Xo‘p", before: "—", after: ", —", paragraph: 1 },
      { text: "dedi", before: "", after: "", paragraph: 1 },
      { text: "u", before: "", after: ".", paragraph: 1 },
    ]);
  });

  it("handles text without words, Cyrillic and invisible characters", () => {
    expect(tokenize("")).toEqual([]);
    expect(tokenize(" … — !")).toEqual([]);
    expect(texts("Ўғил китоб\u00ADча")).toEqual(["Ўғил", "китоб\u00ADча"]);
    expect(normalizeWord("Китоб\u00ADча")).toBe("китобча");
    expect(normalizeWord("O‘G‘IL")).toBe(normalizeWord("oʻgʼil"));
  });
});

describe("measures", () => {
  it("counts self-corrections as correct", () => {
    const s = score(
      reading({
        marks: [
          { word: 1, kind: "misread", said: "boshqa" },
          { word: 2, kind: "skipped" },
          { word: 3, kind: "self-corrected", said: "x" },
        ],
      }),
    );
    expect(s).toMatchObject({ misread: 1, skipped: 1, selfCorrected: 1, errors: 2, correct: 98 });
    expect(s.accuracy).toBe(0.98);
    expect(s.wcpm).toBe(98);
    expect(s.missed).toEqual([
      { word: 1, text: "so‘z1", kind: "misread", said: "boshqa" },
      { word: 2, text: "so‘z2", kind: "skipped" },
    ]);
  });

  it("ignores marks beyond the last word and invalid indexes", () => {
    const s = score(
      reading({
        lastWord: 49,
        marks: [49, 50, 99, 500, -1, 1.5].map((word) => ({ word, kind: "skipped" })),
      }),
    );
    expect(s).toMatchObject({ wordsRead: 50, errors: 1, correct: 49, wcpm: 49 });
  });

  it("uses the latest mark when a word has two", () => {
    const s = score(
      reading({
        marks: [
          { word: 5, kind: "skipped" },
          { word: 5, kind: "self-corrected" },
        ],
      }),
    );
    expect(s).toMatchObject({ errors: 0, selfCorrected: 1 });
  });

  it("reads last word 0 as one word and null as none", () => {
    expect(score(reading({ lastWord: 0 }))).toMatchObject({ wordsRead: 1, accuracy: 1 });
    expect(score(reading({ lastWord: null, marks: marks(3) }))).toMatchObject({
      wordsRead: 0,
      errors: 0,
      accuracy: null,
      focus: null,
      reason: "nothing-read",
    });
  });

  it("clamps a last word past the end of the text", () => {
    expect(score(reading({ lastWord: 5000 })).wordsRead).toBe(100);
    expect(score(reading({ lastWord: Number.NaN })).wordsRead).toBe(0);
  });

  it("has no speed without a time", () => {
    for (const seconds of [0, -5, Number.NaN, Infinity]) {
      expect(score(reading({ seconds }))).toMatchObject({ wcpm: null, reason: "no-time" });
    }
  });

  it("scores comprehension from what was asked only", () => {
    const s = score(reading({ retell: [true, true, false, false], answers: ["partial", null] }));
    expect(s).toMatchObject({ comprehensionPoints: 2.5, comprehensionPossible: 5 });
    expect(s.comprehension).toBe(0.5);
    expect(score(reading({ retell: null, answers: [] })).comprehension).toBeNull();
    // Extra stored entries never count; missing ones count as not told.
    expect(score(reading({ retell: [true], answers: [] })).comprehension).toBe(0.25);
  });
});

describe("focus", () => {
  it("is independent when everything is met", () => {
    expect(verdict()).toEqual(["independent", "all-met"]);
    expect(score(reading()).cautions).toEqual([]);
  });

  it("puts low accuracy before everything else", () => {
    expect(verdict({ marks: marks(11), seconds: 600, retell: null, answers: [] })).toEqual([
      "decoding",
      "accuracy-low",
    ]);
  });

  it("treats exactly 90, 95 and 70 percent and exactly the target as met", () => {
    expect(verdict({ marks: marks(10), targetWcpm: 90 })).not.toContain("accuracy-low");
    expect(verdict({ marks: marks(5), targetWcpm: 95 })).toEqual(["independent", "all-met"]);
    const seven = Array.from({ length: 10 }, (_, i) => i < 7);
    const passage = { ...reading().passage, events: seven.map(String) };
    expect(verdict({ passage, retell: seven, answers: [] })).toEqual(["independent", "all-met"]);
  });

  it("separates slow because of words from slow but accurate", () => {
    expect(verdict({ marks: marks(8), seconds: 120 })).toEqual([
      "decoding",
      "accuracy-borderline-and-slow",
    ]);
    expect(verdict({ marks: marks(2), seconds: 120 })).toEqual(["fluency", "rate-below-target"]);
  });

  it("finds comprehension when reading is sound", () => {
    const low = { retell: [true, false, false, false], answers: ["no" as const, "full" as const] };
    expect(verdict(low)).toEqual(["comprehension", "comprehension-low"]);
    expect(verdict({ ...low, marks: marks(7) })).toEqual(["comprehension", "comprehension-low"]);
    // Still said without a target, with the gap disclosed.
    const s = score(reading({ ...low, targetWcpm: null }));
    expect(s.focus).toBe("comprehension");
    expect(s.cautions).toEqual(["no-target"]);
  });

  it("does not call a borderline reader independent", () => {
    expect(verdict({ marks: marks(8) })).toEqual(["decoding", "accuracy-borderline"]);
    expect(verdict({ marks: marks(8), seconds: 0 })).toEqual(["decoding", "accuracy-borderline"]);
  });

  it("names word work for a borderline reader even when other parts were not measured", () => {
    const borderline = { marks: marks(8) };
    for (const gap of [
      { retell: null, answers: [] },
      { targetWcpm: null },
      { seconds: 0, retell: null, answers: [] },
    ]) {
      expect(verdict({ ...borderline, ...gap })).toEqual(["decoding", "accuracy-borderline"]);
    }
  });

  it("does not blame comprehension for the part that was not read", () => {
    const half = { lastWord: 49, seconds: 30 };
    expect(verdict({ ...half, retell: [true, false, false, false], answers: ["no"] })).toEqual([
      null,
      "text-unfinished",
    ]);
    // Half a text does not show independence either, however good the answers.
    expect(verdict(half)).toEqual([null, "text-unfinished"]);
    expect(score(reading(half)).cautions).toEqual(["text-unfinished"]);
  });

  it("says what is missing instead of guessing", () => {
    expect(verdict({ targetWcpm: null })).toEqual([null, "no-target"]);
    expect(verdict({ targetWcpm: 0 })).toEqual([null, "no-target"]);
    expect(verdict({ seconds: 2 })).toEqual([null, "time-implausible"]);
    expect(verdict({ retell: null, answers: [] })).toEqual([null, "comprehension-skipped"]);
    expect(verdict({ retell: null, answers: ["full", "full"] })).toEqual([
      null,
      "comprehension-too-little",
    ]);
    expect(score(reading({ seconds: 0, retell: null, answers: [] })).cautions).toEqual([
      "no-time",
      "comprehension-skipped",
    ]);
  });

  it("does not judge a very short reading unless the errors already prove difficulty", () => {
    const short = { lastWord: 11, seconds: 60 };
    expect(verdict(short)).toEqual([null, "too-few-words"]);
    expect(verdict({ ...short, marks: marks(2) })).toEqual([null, "too-few-words"]);
    expect(verdict({ ...short, marks: marks(3) })).toEqual(["decoding", "accuracy-low"]);
  });
});

describe("an implausible reading time", () => {
  const fast = { seconds: 2, lastWord: 41 };

  it("gives 42 words in 2 seconds no rate, no accuracy and no focus", () => {
    const s = score(reading(fast, 42));
    expect(s).toMatchObject({ wcpm: null, accuracy: null, focus: null });
    expect(s.reason).toBe("time-implausible");
    expect(s.cautions).toContain("time-implausible");
  });

  it("refuses the speed of a wrong recording, but keeps a fast reader", () => {
    expect(score(reading({ seconds: 12.6, lastWord: 51 }, 52)).accuracy).toBeNull();
    expect(score(reading({ seconds: 34 })).wcpm).toBeCloseTo(176.5, 1);
  });

  it("gives no other focus either", () => {
    const poor = { ...fast, retell: [false, false, false, false], answers: [] };
    expect(verdict({ ...poor, marks: marks(3) }, 42)).toEqual([null, "time-implausible"]);
  });

  it("still names word work when the errors alone prove it", () => {
    const s = score(reading({ ...fast, marks: marks(10) }, 42));
    expect(s).toMatchObject({ wcpm: null, focus: "decoding", reason: "accuracy-low" });
    expect(s.accuracy).toBeCloseTo(32 / 42);
  });
});

describe("reading time from a checked recording", () => {
  const timings = (n: number, seconds: number, total = 100) =>
    Array.from({ length: total }, (_, i) =>
      i < n ? { start: 1 + (i * seconds) / n, end: 1 + ((i + 1) * seconds) / n } : null,
    );
  const speech = (t: ReturnType<typeof timings>) => ({
    model: "scribe_v2",
    timings: t,
    repeats: [],
    pauses: [],
  });

  it("uses the clock without a recording", () => {
    expect(score(reading()).time).toEqual({ used: 60, clock: 60, span: null, differ: false });
  });

  it("uses the measured span and says when the clock disagrees", () => {
    const s = score(reading({ seconds: 2, speech: speech(timings(100, 80)) }));
    expect(s.time).toEqual({ used: 80, clock: 2, span: 80, differ: true });
    expect(s.wcpm).toBeCloseTo(75);
    expect(score(reading({ speech: speech(timings(100, 55)) })).time.differ).toBe(false);
  });

  it("uses the teacher's time over the span, and keeps the span to show", () => {
    const edited = { ...speech(timings(100, 80)), timeByTeacher: true as const };
    const s = score(reading({ seconds: 120, speech: edited }));
    expect(s.time).toEqual({ used: 120, clock: 120, span: 80, differ: true });
    expect(s.wcpm).toBeCloseTo(50);
    expect(score(reading({ seconds: 0, speech: edited })).wcpm).toBeNull();
  });

  it("does not use a span that covers only part of what was read", () => {
    const s = score(reading({ speech: speech(timings(40, 30)) }));
    expect(s.time).toEqual({ used: 60, clock: 60, span: null, differ: false });
  });
});

describe("recurringMissedWords", () => {
  it("counts sessions, not occurrences, across case and apostrophes", () => {
    const session = (text: string, words: number[]) =>
      reading({
        passage: { ...reading().passage, body: text },
        lastWord: 3,
        marks: words.map((word) => ({ word, kind: "misread" })),
      });
    expect(
      recurringMissedWords([
        session("Bog‘ga bordi bog‘ga keldi", [0, 1, 2]),
        session("U bogʻga kirdi tez", [1, 2]),
      ]),
    ).toEqual([{ text: "Bog‘ga", times: 2 }]);
  });
});
