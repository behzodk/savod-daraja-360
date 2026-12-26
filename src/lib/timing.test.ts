import { describe, expect, it } from "vitest";

import fixture from "./fixtures/speech-real.json";
import { tokenize } from "./score";
import type { HeardWord } from "./speech";
import { alignReading, readingInsights, speechOf } from "./timing";

const tokens = tokenize(fixture.passage);
type Name = keyof typeof fixture.readings;
const heard = (name: Name): HeardWord[] => fixture.readings[name].words;

function read(name: Name) {
  const reading = alignReading(tokens, heard(name));
  const { timings, repeats, pauses, marks } = reading;
  return { ...reading, insights: readingInsights(tokens, timings, repeats, pauses, marks) };
}
const word = (index: number) => tokens[index].text;
const say = (text: string, start: number | null, end: number | null): HeardWord => ({
  text,
  start,
  end,
  confidence: null,
});

describe("alignReading on real recordings", () => {
  it("times every word of a faithful reading", () => {
    const r = read("perfect");
    expect(r).toMatchObject({ marks: [], repeats: [], pauses: [], lastWord: tokens.length - 1 });
    expect(r.timings).toHaveLength(tokens.length);
    expect(r.timings[0]).toEqual({ start: 0.06, end: 0.54 });
    expect(r.timings.every(Boolean)).toBe(true);
  });

  it("finds exactly the four errors, and that two words lost their middle", () => {
    const r = read("errors");
    expect(r.marks.map((m) => [word(m.word), m.kind, m.said])).toEqual([
      ["ketayotganda", "misread", "ketganda"],
      ["uyda", "skipped", undefined],
      ["avtobus", "misread", "avtobusni"],
      ["sumkasini", "misread", "sumkani"],
    ]);
    expect(r.timings[4]).toBeNull();
    const [pattern] = r.insights.errorPattern;
    expect(pattern.kind).toBe("middle-dropped");
    expect(pattern.misreads).toBe(3);
    expect(pattern.examples.map((e) => e.said)).toEqual(["ketganda", "sumkani"]);
  });

  it("finds the three hesitations and no errors", () => {
    const r = read("hesitant");
    expect(r.marks).toEqual([]);
    expect(r.pauses.map((p) => [word(p.beforeWord), p.seconds])).toEqual([
      ["ketayotganda", 3.08],
      ["chiqquncha", 4.22],
      ["piyoda", 2.22],
    ]);
    expect(r.insights.longestPauses.map((p) => word(p.beforeWord))).toEqual([
      "chiqquncha",
      "ketayotganda",
      "piyoda",
    ]);
  });

  it("reports a repeated word and a false start without counting either as an error", () => {
    const r = read("repeats");
    // The one mark is the service mishearing a word that was read correctly ("sunkasini").
    expect(r.marks.map((m) => word(m.word))).toEqual(["sumkasini"]);
    expect(r.repeats.map((x) => [word(x.word), x.said])).toEqual([
      ["daftarini", "daftarini"],
      ["chiqquncha", "chiq-"],
    ]);
    // The false start shares its heard word, so it has that word's times.
    expect(r.repeats[1]).toMatchObject({ start: 9.6, end: 10.5 });
    expect(r.insights.repeats).toEqual(r.repeats);
  });

  it("ends where the child stopped", () => {
    const r = read("partial");
    expect(r.lastWord).toBe(10); // the eleventh word
    expect(word(10)).toBe("qaytdi");
    expect(r.marks).toEqual([]);
    expect(r.timings.slice(11).every((t) => t === null)).toBe(true);
    expect(r.insights.span).toEqual({ seconds: 7, from: 0, to: 10 });
    expect(r.insights.wordsPerMinute).toBeCloseTo((11 * 60) / 7);
    expect(r.insights.thirds?.map((t) => t.wordsPerMinute === null)).toEqual([false, true, true]);
  });

  it.each(["other", "silence", "noise"] as const)("says nothing about %s", (name) => {
    const r = read(name);
    expect(r).toMatchObject({ lastWord: null, marks: [], repeats: [], pauses: [] });
    expect(r.timings).toEqual(tokens.map(() => null));
    expect(r.insights).toEqual({
      span: null,
      wordsPerMinute: null,
      thirds: null,
      longestPauses: [],
      slowest: [],
      repeats: [],
      errorPattern: [],
    });
  });

  it("KNOWN LIMITATION: nonsense words are written down as the real ones", () => {
    const marked = read("nonsense_word").marks.map((m) => word(m.word));
    // The child said "avtokus" and "piyola".
    expect(marked).not.toContain("avtobus");
    expect(marked).not.toContain("piyoda");
  });
});

describe("alignReading with imperfect service output", () => {
  const short = tokenize("Bola kitob o‘qidi.");

  it("never counts a sound description as a word", () => {
    const r = alignReading(short, [
      say("Bola", 0, 0.4),
      say("[laughs]", 0.5, 0.9),
      say("(shovqin)", 1, 1.1),
      say("kitob", 1.2, 1.6),
      say("o'qidi", 1.7, 2.1),
    ]);
    expect(r).toMatchObject({ marks: [], repeats: [], pauses: [], lastWord: 2 });
    expect(alignReading(short, [say("[laughs]", 0, 1)]).lastWord).toBeNull();
  });

  it("leaves missing times missing and finds no pause across them", () => {
    const r = alignReading(short, [
      say("Bola", 0, 0.4),
      say("kitob", null, null),
      say("o'qidi", 9, 9.4),
    ]);
    expect(r.timings).toEqual([{ start: 0, end: 0.4 }, null, { start: 9, end: 9.4 }]);
    expect(r.pauses).toEqual([]);
  });

  it("drops times that are backwards or out of order, and allows overlaps", () => {
    const r = alignReading(short, [
      say("Bola", 0, 0.6),
      say("kitob", 0.4, 0.9),
      say("o'qidi", 2, 1),
    ]);
    expect(r.timings).toEqual([{ start: 0, end: 0.6 }, { start: 0.4, end: 0.9 }, null]);
    const jumped = alignReading(short, [
      say("Bola", 0, 0.4),
      say("kitob", 30, 30.4),
      say("o'qidi", 1, 1.4),
    ]);
    expect(jumped.timings).toEqual([{ start: 0, end: 0.4 }, null, null]);
    expect(jumped.pauses).toEqual([]);
  });

  it("allows a longer pause after a sentence ends", () => {
    const two = tokenize("Bir ikki. Uch to‘rt.");
    const at = (gap: number) =>
      alignReading(two, [
        say("bir", 0, 0.4),
        say("ikki", 0.5, 0.9),
        say("uch", 0.9 + gap, 1.3 + gap),
        say("to'rt", 1.4 + gap, 1.8 + gap),
      ]).pauses;
    expect(at(1.3)).toEqual([]);
    expect(at(2)).toEqual([{ beforeWord: 2, seconds: 2 }]);
  });
});

describe("readingInsights", () => {
  const body = tokenize("maktabga ketdik qoldi ukasi xola tog‘a daftar kitobim");
  const misread = (...pairs: [number, string][]) =>
    readingInsights(
      body,
      body.map(() => null),
      [],
      [],
      pairs.map(([w, said]) => ({ word: w, kind: "misread" as const, said })),
    ).errorPattern.map((p) => [p.kind, p.examples.length]);

  it("needs two examples of a kind", () => {
    expect(misread([0, "maktab"])).toEqual([]);
    expect(misread([0, "maktab"], [1, "ket"])).toEqual([["ending-dropped", 2]]);
    expect(misread([0, "mabga"], [7, "kiim"])).toEqual([["middle-dropped", 2]]);
    expect(misread([0, "olma"], [6, "shamol"])).toEqual([["different-word", 2]]);
  });

  it("names Uzbek letter confusions", () => {
    expect(misread([2, "quldi"])).toEqual([]);
    expect(misread([2, "quldi"], [3, "o‘kasi"])).toEqual([["o‘/u/o", 2]]);
    expect(misread([2, "koldi"], [3, "uqasi"])).toEqual([["q/k", 2]]);
    expect(misread([4, "hola"], [4, "hola"])).toEqual([["x/h", 2]]);
    expect(misread([5, "toga"], [5, "toga"])).toEqual([["g‘/g", 2]]);
  });
});

describe("slowest words", () => {
  it.each(["perfect", "errors", "partial"] as const)("are none in the even reading %s", (name) => {
    expect(read(name).insights.slowest).toEqual([]);
  });

  it("is the one word that was drawn out", () => {
    const body = tokenize("Bola kitob daftar maktab ruchka");
    const spoken = (long: number) =>
      [0.5, 0.5, long, 0.5, 0.5].map((seconds, i) => ({ start: i * 3, end: i * 3 + seconds }));
    const slowest = (long: number) =>
      readingInsights(body, spoken(long), [], [], []).slowest.map((s) => s.word);
    expect(slowest(2)).toEqual([2]);
    // Twice the reader's pace, but too short to matter.
    expect(
      readingInsights(
        body,
        spoken(0.7).map((t, i) => (i === 2 ? t : { start: t.start, end: t.start + 0.25 })),
        [],
        [],
        [],
      ).slowest,
    ).toEqual([]);
    // Long, but not much slower than the rest.
    expect(slowest(0.9)).toEqual([]);
  });
});

describe("speechOf", () => {
  it("keeps timings, repeats and pauses, never the words heard", () => {
    const speech = speechOf("scribe_v2", alignReading(tokens, heard("repeats")));
    expect(Object.keys(speech!)).toEqual(["model", "timings", "repeats", "pauses"]);
  });

  it("is nothing when nothing could be timed", () => {
    expect(speechOf("scribe_v2", alignReading(tokens, heard("other")))).toBeUndefined();
  });
});
