/** Faults in what the timings were taken to show: each case is a reading that was once misstated. */
import { describe, expect, it } from "vitest";

import { readSpeech, score, speakingSpan, tokenize } from "./score";
import type { HeardWord } from "./speech";
import { alignReading, readingInsights, speechOf } from "./timing";
import type { Observation, Speech } from "./types";

const body =
  "Akmal maktabga ketayotganda daftarini uyda qoldirganini esladi. U tezda ortiga qaytdi. " +
  "Daftarini olib chiqquncha avtobus ketib qoldi. Akmal maktabga piyoda borishga majbur bo‘ldi. " +
  "Ertasi kuni u sumkasini uydan chiqishdan oldin tekshirdi.";
const tokens = tokenize(body);
const text = tokens.map((t) => t.text);

/** Each word said for `length` seconds, `gap` between words, from `at`. */
function spoken(words: string[], at = 0, length = 0.5, gap = 0.1): HeardWord[] {
  return words.map((word, i) => {
    const start = at + i * (length + gap);
    return { text: word, start, end: start + length, confidence: null };
  });
}
const endOf = (heard: HeardWord[]) => heard.at(-1)!.end!;
const observe = (speech: Speech, extra: Partial<Observation> = {}): Observation => ({
  passage: { id: "t", title: "t", grade: 3, body, events: [], questions: [] },
  seconds: 0,
  lastWord: text.length - 1,
  marks: [],
  retell: null,
  answers: [],
  targetWcpm: 60,
  speech,
  ...extra,
});

describe("a reading started again", () => {
  const first = spoken(text.slice(0, 20), 0, 1, 0.1);
  const again = spoken(text, endOf(first) + 3, 0.6, 0.1);
  const reading = alignReading(tokens, [...first, ...again]);

  it("is timed from the abandoned run", () => {
    expect(reading.restartedFrom).toBe(0);
    const speech = speechOf("m", reading)!;
    expect(speech.restartedFrom).toBe(0);
    const result = score(observe(speech));
    expect(result.time.span).toBeCloseTo(endOf(again), 1);
    expect(result.wcpm).toBeCloseTo((31 * 60) / endOf(again), 1);
  });

  it("is not started again by talk before the reading", () => {
    const talk = spoken(["qani", "boshla", "akmal", "maktabga"], 0);
    const r = alignReading(tokens, [...talk, ...spoken(text, 10)]);
    expect(r.restartedFrom).toBeUndefined();
    expect(speechOf("m", r)).not.toHaveProperty("restartedFrom");
  });

  it("has no thirds: the second run was practised", () => {
    const insights = readingInsights(tokens, reading.timings, [], [], [], 0);
    expect(insights.thirds).toBeNull();
    expect(insights.span!.seconds).toBeCloseTo(endOf(again), 1);
  });

  it("counts the time before the first aligned word in a span", () => {
    expect(speakingSpan([{ start: 30, end: 31 }], 10)!.seconds).toBe(21);
  });
});

describe("a slow reader", () => {
  it("still has long stops", () => {
    // 1.6 s a word and 1.5 s between words: 2.5 rhythms would be almost 8 s.
    let at = 0;
    const heard = text.map((word, i) => {
      at += [3, 15, 22].includes(i) ? 5.5 : i ? 1.5 : 0;
      const w = { text: word, start: at, end: at + 1.6, confidence: null };
      at += 1.6;
      return w;
    });
    expect(alignReading(tokens, heard).pauses.map((p) => p.beforeWord)).toEqual([3, 15, 22]);
  });
});

describe("words the service did not return", () => {
  const heard = spoken(text).filter((_, i) => i < 4 || i > 6);

  it("hold no pause", () => {
    // The three missing words leave 1.9 s of silence before word 7.
    expect(alignReading(tokens, heard).pauses).toEqual([]);
  });

  it("leave their third without a pace", () => {
    const r = alignReading(tokens, heard);
    const thirds = readingInsights(tokens, r.timings, [], [], []).thirds!;
    expect(thirds.map((t) => t.wordsPerMinute === null)).toEqual([true, false, false]);
  });
});

describe("readSpeech", () => {
  const speech: Speech = {
    model: "m",
    timings: [{ start: 0, end: 1 }, null, { start: 5, end: 6 }, { start: 7, end: 8 }],
    repeats: [
      { word: 0, said: "a", start: null, end: null },
      { word: 3, said: "b", start: null, end: null },
    ],
    pauses: [
      { beforeWord: 2, seconds: 4 },
      { beforeWord: 3, seconds: 1 },
    ],
  };
  it("cuts at the last word read and drops a pause across an unheard word", () => {
    expect(readSpeech(speech, 3)).toEqual({
      model: "m",
      timings: speech.timings.slice(0, 3),
      repeats: [speech.repeats[0]],
      pauses: [],
    });
    expect(readSpeech(speech, 4).pauses).toEqual([{ beforeWord: 3, seconds: 1 }]);
  });
});

describe("how a word was changed", () => {
  const written = tokenize("ketayotganda qoldirganini sumkasini kitobni daftarni avtobus maktabga");
  const kinds = (...pairs: [number, string][]) =>
    readingInsights(
      written,
      written.map(() => null),
      [],
      [],
      pairs.map(([word, said]) => ({ word, kind: "misread" as const, said })),
    ).errorPattern.map((p) => [p.kind, p.examples.length]);

  it("is a lost middle when the ending is still there", () => {
    expect(kinds([0, "ketganda"], [1, "qolganini"], [2, "sumkani"])).toEqual([
      ["middle-dropped", 3],
    ]);
  });

  it("is nothing nameable when one letter changed inside", () => {
    expect(kinds([3, "kitabni"], [4, "daftorni"])).toEqual([]);
    expect(kinds([3, "kitabni"], [6, "maktobga"])).toEqual([]);
  });

  it("is a changed ending when something was added or swapped at the end", () => {
    expect(kinds([5, "avtobusni"], [6, "maktabda"])).toEqual([["ending-changed", 2]]);
  });
});

describe("going back over several words", () => {
  const heard = spoken([...text.slice(0, 14), ...text.slice(8, 14), ...text.slice(14)]);
  const r = alignReading(tokens, heard);

  it("counts every word gone back over", () => {
    expect(r.repeats.map((x) => x.word)).toEqual([8, 9, 10, 11, 12, 13]);
  });

  it("gives no pace to a third that holds a repeat: it would pass for slow reading", () => {
    const thirds = readingInsights(tokens, r.timings, r.repeats, [], []).thirds!;
    expect(thirds.map((t) => t.wordsPerMinute === null)).toEqual([true, true, false]);
  });
});
