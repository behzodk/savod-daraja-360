/** Every row of design-v3.md section 4, at its limit and just below. */
import { describe, expect, it } from "vitest";

import { patternOf, selectInsights, type InsightKind } from "./insights";
import { demoData } from "@/lib/demo-data";
import { TEST_PASSAGE, testReading } from "@/lib/test-reading";
import type { Mark, Observation, Speech, WordTiming } from "@/lib/types";

const short = "kitob";
const long = "kitoblarim"; // ten letters

/** `words` of the given text, each said in 0.4 s, one after another. */
function make(
  words: string[],
  extra: Partial<Omit<Observation, "speech">> & {
    speech?: Partial<Speech>;
    times?: (WordTiming | null)[];
  } = {},
): Observation {
  const { speech, times, ...rest } = extra;
  const timings = times ?? words.map((_, i) => ({ start: i * 0.5, end: i * 0.5 + 0.4 }));
  return {
    passage: { id: "t", title: "t", grade: 2, body: words.join(" "), events: [], questions: [] },
    seconds: (words.length - 1) * 0.5 + 0.4,
    lastWord: words.length - 1,
    marks: [],
    retell: null,
    answers: [],
    targetWcpm: null,
    ...rest,
    ...(speech ? { speech: { model: "m", timings, repeats: [], pauses: [], ...speech } } : {}),
  };
}
const many = (n: number, word = short) => Array<string>(n).fill(word);
const kinds = (o: Observation) => selectInsights(o).map((i) => i.kind);
const has = (o: Observation, kind: InsightKind) => kinds(o).includes(kind);
const misread = (word: number, said: string): Mark => ({ word, kind: "misread", said });

describe.each<[InsightKind, string[], string[]]>([
  ["ending-changed", ["maktabga", "daftarni"], ["maktabda", "daftarga"]],
  ["ending-dropped", ["maktabga", "daftarni"], ["maktab", "daftar"]],
  ["middle-dropped", ["qoldirganini", "sumkasini"], ["qoganini", "sukasini"]],
  ["different-word", ["avtobus", "piyoda"], ["mashina", "velik"]],
  ["letter-pair", ["qoldi", "qaytdi"], ["koldi", "kaytdi"]],
])("%s", (kind, words, said) => {
  const marks = words.map((_, i) => misread(i, said[i]));
  it("needs two examples", () => {
    expect(has(make(words, { marks }), kind)).toBe(true);
    expect(has(make(words, { marks: marks.slice(1) }), kind)).toBe(false);
  });
});

describe("error sentences", () => {
  it("counts the pattern among all misread words and names the letters", () => {
    const o = make(["qoldi", "qaytdi", "avtobus"], {
      marks: [misread(0, "koldi"), misread(1, "kaytdi"), misread(2, "mashina")],
    });
    expect(selectInsights(o)[0].text).toEqual([
      "“q” va “k” harflari 2 ta so‘zda almashgan.",
      "The letters “q” and “k” were swapped in 2 words.",
    ]);
    const endings = make(["maktabga", "daftarni"], {
      marks: [misread(0, "maktabda"), misread(1, "daftarga")],
    });
    expect(selectInsights(endings)[0].text[1]).toContain("2 of 2 misread words");
    expect(patternOf(endings)?.examples.map((e) => e.text)).toEqual(["maktabga", "daftarni"]);
    expect(patternOf(o)).toBeNull();
  });
});

describe("waits", () => {
  const pauses = (...words: number[]) => words.map((beforeWord) => ({ beforeWord, seconds: 2 }));
  const text = (longAt: number[], n = 20) => many(n).map((w, i) => (longAt.includes(i) ? long : w));

  it("before long words: two waits, half of them, twice the words' share", () => {
    // 1 of 2 waits, and long words are 5 of 20: exactly twice the share.
    const at = [2, 8, 9, 10, 11];
    expect(has(make(text(at), { speech: { pauses: pauses(2, 4) } }), "waits-before-long")).toBe(
      true,
    );
    // A sixth long word: half the waits is now less than twice the share.
    const more = make(text([...at, 12]), { speech: { pauses: pauses(2, 4) } });
    expect(has(more, "waits-before-long")).toBe(false);
    // Fewer than half.
    const third = make(text([2]), { speech: { pauses: pauses(2, 4, 6) } });
    expect(has(third, "waits-before-long")).toBe(false);
    // One wait only.
    const one = make(text([2]), { speech: { pauses: pauses(2) } });
    expect(has(one, "waits-before-long")).toBe(false);
  });

  it("the longest wait: from one wait, and only when the row above is silent", () => {
    const one = make(many(10), { speech: { pauses: [{ beforeWord: 3, seconds: 2.5 }] } });
    expect(selectInsights(one)[0].text[0]).toBe(
      "Eng uzun to‘xtash “kitob” so‘zi oldida: 2,5 soniya.",
    );
    expect(has(make(many(10), { speech: {} }), "longest-wait")).toBe(false);
    const shown = make(text([2, 4]), { speech: { pauses: pauses(2, 4) } });
    expect(has(shown, "waits-before-long")).toBe(true);
    expect(has(shown, "longest-wait")).toBe(false);
  });

  it("no waits: none, from thirty words", () => {
    expect(has(make(many(30), { speech: {} }), "no-waits")).toBe(true);
    expect(has(make(many(29), { speech: {} }), "no-waits")).toBe(false);
    expect(has(make(many(30), { speech: { pauses: pauses(2) } }), "no-waits")).toBe(false);
    expect(has(make(many(30)), "no-waits")).toBe(false);
  });
});

describe("pace across the text", () => {
  /** Thirty words in three tens; each word of a third takes `steps` seconds. */
  const paced = (steps: number[], n = 30) => {
    let at = 0;
    const times = many(n).map((_, i) => {
      const step = steps[Math.floor((i * 3) / n)];
      const time = { start: at, end: at + step };
      at += step;
      return time;
    });
    return make(many(n), { times, speech: {}, seconds: at });
  };

  it("slowing: the last third at least 20% below the first", () => {
    expect(has(paced([0.4, 0.45, 0.5]), "slowing-down")).toBe(true);
    expect(has(paced([0.4, 0.45, 0.49]), "slowing-down")).toBe(false);
  });

  it("speeding: the last third at least 20% above the first", () => {
    expect(has(paced([0.6, 0.55, 0.5]), "speeding-up")).toBe(true);
    expect(has(paced([0.59, 0.55, 0.5]), "speeding-up")).toBe(false);
  });

  it("needs thirty words read", () => {
    expect(has(paced([0.4, 0.5, 0.8], 29), "slowing-down")).toBe(false);
  });
});

describe("repeats, slow words, self-correction", () => {
  const repeat = (word: number) => ({ word, said: "kitob", start: null, end: null });

  it("repeats from two words", () => {
    expect(has(make(many(8), { speech: { repeats: [repeat(1), repeat(3)] } }), "repeats")).toBe(
      true,
    );
    expect(has(make(many(8), { speech: { repeats: [repeat(1)] } }), "repeats")).toBe(false);
  });

  it("slow words of four letters or more", () => {
    const slow = (word: string) => {
      const words = [...many(6), word];
      const times = words.map((_, i) => ({ start: i, end: i + (i === 6 ? 0.9 : 0.3) }));
      return make(words, { times, speech: {}, seconds: 7 });
    };
    expect(has(slow("uyda"), "slow-words")).toBe(true);
    expect(has(slow("uch"), "slow-words")).toBe(false);
  });

  it("self-correction from one", () => {
    expect(
      has(make(many(5), { marks: [{ word: 1, kind: "self-corrected" }] }), "self-correction"),
    ).toBe(true);
    expect(has(make(many(5)), "self-correction")).toBe(false);
  });
});

describe("the text but not the reasons", () => {
  const asked = (answers: Observation["answers"]) => {
    const o = make(many(5), { answers });
    o.passage.questions = [
      { ask: "a", answer: "a", kind: "literal" },
      { ask: "b", answer: "b", kind: "literal" },
      { ask: "c", answer: "c", kind: "inference" },
    ];
    return has(o, "text-not-reasons");
  };
  it("needs every literal question full and one inference missed", () => {
    expect(asked(["full", "full", "no"])).toBe(true);
    expect(asked(["full", "partial", "no"])).toBe(false);
    expect(asked(["full", null, "no"])).toBe(false);
    expect(asked(["full", "full", "partial"])).toBe(false);
  });
});

describe("the clock and the recording", () => {
  const o = (seconds: number, timeByTeacher?: true) =>
    make(many(21), { seconds, speech: { timeByTeacher } });
  // The recording spans 10.4 s.
  it("differ by over 20% of the clock, and only the teacher is told", () => {
    expect(has(o(13.01), "clock-differs")).toBe(true);
    expect(has(o(12.99), "clock-differs")).toBe(false);
    expect(selectInsights(o(20)).find((i) => i.kind === "clock-differs")?.teacherOnly).toBe(true);
    expect(selectInsights(o(10.4), 20).map((i) => i.kind)).toContain("clock-differs");
  });
  it("is silent when the teacher set the time", () => {
    expect(has(o(20, true), "clock-differs")).toBe(false);
  });
});

describe("real readings", () => {
  const of = (name: "hesitant" | "repeats") => {
    const reading = testReading(name);
    return {
      passage: TEST_PASSAGE,
      seconds: reading.speech!.timings.at(-1)!.end,
      lastWord: reading.lastWord,
      marks: [],
      retell: null,
      answers: [],
      targetWcpm: 50,
      speech: reading.speech,
    };
  };
  it("says what the hesitant reading did", () => {
    expect(kinds(of("hesitant"))).toEqual(["waits-before-long", "speeding-up"]);
    expect(selectInsights(of("hesitant"))[0].words).toEqual([2, 13]);
  });
  it("says what the repeating reading did", () => {
    expect(kinds(of("repeats"))).toContain("repeats");
  });
});

describe("the sample class", () => {
  const data = demoData(new Date("2026-12-26T06:00:00Z"));
  const nigora = data.students.find((s) => s.name === "Nigora")!;

  it("times only Nigora, from the test recording", () => {
    expect(data.assessments.filter((a) => a.speech).map((a) => a.studentId)).toEqual([
      nigora.id,
      nigora.id,
    ]);
    const [earlier, later] = data.assessments.filter((a) => a.studentId === nigora.id);
    expect([earlier.seconds, later.seconds]).toEqual([30, 20]);
    expect(earlier.speech).toEqual(testReading("hesitant").speech);
    expect(later.speech).toEqual(testReading("repeats").speech);
  });
});
