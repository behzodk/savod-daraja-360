/** No sentence about a reading that the recording does not carry. */
import { describe, expect, it } from "vitest";

import { selectInsights } from "./insights";
import type { Observation, Speech, WordTiming } from "@/lib/types";

/** Thirty words, 0.4 s each, 0.1 s apart. */
const even = (n = 30): WordTiming[] =>
  Array.from({ length: n }, (_, i) => ({ start: i * 0.5, end: i * 0.5 + 0.4 }));

function make(speech: Partial<Speech> = {}, extra: Partial<Observation> = {}, n = 30): Observation {
  return {
    passage: {
      id: "t",
      title: "t",
      grade: 2,
      body: Array(n).fill("kitob").join(" "),
      events: [],
      questions: [],
    },
    seconds: n / 2,
    lastWord: n - 1,
    marks: [],
    retell: null,
    answers: [],
    targetWcpm: null,
    speech: { model: "m", timings: even(n), repeats: [], pauses: [], ...speech },
    ...extra,
  };
}
const kinds = (o: Observation) => selectInsights(o).map((i) => i.kind);

describe("no long stops", () => {
  it("is not said across a silence of two seconds", () => {
    const timings = even().map((t, i) => (i < 10 ? t : { start: t.start + 2, end: t.end + 2 }));
    expect(kinds(make({}))).toContain("no-waits");
    expect(kinds(make({ timings }))).not.toContain("no-waits");
  });

  it("is not said of a reading started again", () => {
    const o = make({
      restartedFrom: 0,
      timings: even().map((t) => ({ start: t.start + 20, end: t.end + 20 })),
      pauses: [{ beforeWord: 3, seconds: 2 }],
      repeats: [1, 2].map((word) => ({ word, said: "kitob", start: null, end: null })),
    });
    for (const kind of ["no-waits", "longest-wait", "slowing-down", "repeats"]) {
      expect(kinds(o)).not.toContain(kind);
    }
  });

  it("is not said from a partial recording", () => {
    const half = even().map((t, i) => (i < 15 ? t : null));
    expect(kinds(make({ timings: half }))).not.toContain("no-waits");
    const late = even().map((t, i) => (i < 1 ? null : t));
    expect(kinds(make({ timings: late }))).not.toContain("no-waits");
  });

  it("is not said, nor a longest stop, where a longer silence hides an unheard word", () => {
    const timings = even().map((t, i) =>
      i === 10 ? null : i > 10 ? { start: t.start + 5, end: t.end + 5 } : t,
    );
    const o = make({ timings, pauses: [{ beforeWord: 3, seconds: 1 }] });
    expect(kinds(o)).not.toContain("longest-wait");
    expect(kinds(o)).not.toContain("no-waits");
  });
});

describe("beyond the last word read", () => {
  it("has no say in the thirds: they are of the words read", () => {
    let at = 0;
    const timings = Array.from({ length: 30 }, (_, i) => {
      const start = at;
      at += i < 20 ? 0.4 : 0.8;
      return { start, end: at };
    });
    const o = make({ timings }, { lastWord: 29, seconds: at }, 45);
    expect(kinds(o)).toContain("slowing-down");
  });
});

describe("sentences that must be exactly true", () => {
  const stops = [3, 8].map((beforeWord) => ({ beforeWord, seconds: 2.5 }));

  it("names every stop that is equally the longest", () => {
    const [row] = selectInsights(make({ pauses: stops }));
    expect(row.words).toEqual([3, 8]);
    expect(row.text[1]).toBe("The longest stops, 2.5 seconds each, were before “kitob”, “kitob”.");
  });

  it("names no drawn-out word after a second start", () => {
    const timings = even().map((t, i) => (i === 5 ? { start: t.start, end: t.start + 3 } : t));
    expect(kinds(make({ timings }))).toContain("slow-words");
    expect(kinds(make({ timings, restartedFrom: 0 }))).not.toContain("slow-words");
  });
});
