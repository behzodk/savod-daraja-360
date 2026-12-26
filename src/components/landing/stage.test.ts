import { describe, expect, it } from "vitest";

import {
  CHIPS,
  confirmed,
  HEARING,
  observationOf,
  paceOf,
  READINGS,
  SILENCE_SECONDS,
  WORDS,
} from "./reading";
import { patternOf } from "@/components/insight/insights";
import { score } from "@/lib/score";

const errors = READINGS.errors;
const answer = (yes: number[]) =>
  observationOf(
    errors,
    confirmed(errors.marks, Object.fromEntries(yes.map((word) => [word, true]))),
  );

describe("the landing stage", () => {
  it("shows four recorded responses", () => {
    expect(CHIPS).toEqual(["hesitant", "errors", "perfect", "silence"]);
  });

  it("has three waits in the hesitant reading, the longest before chiqquncha", () => {
    const { pauses, marks } = READINGS.hesitant;
    expect(marks).toEqual([]);
    expect(pauses.map((p) => WORDS[p.beforeWord])).toEqual([
      "ketayotganda",
      "chiqquncha",
      "piyoda",
    ]);
    expect(pauses[1].seconds).toBeCloseTo(4.2, 1);
  });

  it("proposes four differences and counts none until it is accepted", () => {
    expect(errors.marks.map((m) => WORDS[m.word])).toEqual([
      "ketayotganda",
      "uyda",
      "avtobus",
      "sumkasini",
    ]);
    expect(score(observationOf(errors))).toMatchObject({ errors: 0, correct: 31 });
  });

  it("concludes from the answers: all yes, all no, mixed", () => {
    const words = errors.marks.map((m) => m.word);
    expect(score(answer(words))).toMatchObject({
      errors: 4,
      focus: "decoding",
      reason: "accuracy-low",
    });
    expect(score(answer([]))).toMatchObject({ errors: 0, focus: null, reason: "no-target" });
    expect(score(answer(words.slice(0, 2)))).toMatchObject({
      errors: 2,
      focus: "decoding",
      reason: "accuracy-borderline",
    });
  });

  it("finds the lost middle at the second confirmed one, not before", () => {
    const [first, skipped, ending, second] = errors.marks.map((m) => m.word);
    expect(patternOf(answer([first, skipped, ending]))).toBeNull();
    expect(patternOf(answer([first, ending, second]))).toMatchObject({
      kind: "middle-dropped",
      misreads: 3,
      examples: [{ said: "ketganda" }, { said: "sumkani" }],
    });
  });

  it("gives nothing for silence", () => {
    expect(SILENCE_SECONDS).toBe(8);
    expect(READINGS.silence).toMatchObject({ marks: [], lastWord: null, pauses: [] });
    expect(READINGS.silence.speech).toBeUndefined();
    expect(score(observationOf(READINGS.silence))).toMatchObject({
      accuracy: null,
      wcpm: null,
      focus: null,
    });
  });

  it("compares two readings at nearly the same pace", () => {
    expect(Math.round(paceOf(READINGS.perfect)!)).toBe(99);
    expect(Math.round(paceOf(errors)!)).toBe(99);
  });

  it("reports what the service missed and what it flagged wrongly", () => {
    expect(HEARING.missed).toEqual([
      { said: "avtokus", written: "avtobus", wrote: "avtobus" },
      { said: "piyola", written: "piyoda", wrote: "piyoda" },
    ]);
    expect(HEARING.falseAlarms).toEqual([
      { written: "sumkasini", said: "sumkasini", wrote: "sunkasini" },
    ]);
  });
});
