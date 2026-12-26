import { expect, it } from "vitest";
import { acceptProposal, setSaid } from "@/components/marks";
import { builtinPassages } from "./content";
import { demoData } from "./demo-data";
import { newDraft, reducer, toAssessment } from "./draft";
import { score, tokenize } from "./score";
import { createDemoStore } from "./store.demo";
import { storyFor } from "./story";
import { alignReading, speechOf } from "./timing";

it("gives every built-in story a distinct spelling choice about a story word", () => {
  for (const p of builtinPassages) {
    const item = storyFor(p)!;
    expect(item.expected).not.toBe(item.blank.replace("_", item.other));
    expect(p.body.toLowerCase()).toContain(item.expected);
  }
});

it("takes a recording transcript through teacher review into the pupil's dated history", async () => {
  const now = new Date("2026-12-26T08:00:00Z");
  const student = demoData(now).students[0];
  const passage = builtinPassages[0];
  const tokens = tokenize(passage.body);
  const reading = alignReading(
    tokens,
    tokens.slice(0, 12).map(({ text }, i) => ({
      text: i === 1 ? "mushuk" : text,
      start: i,
      end: i + 0.7,
      confidence: 1,
    })),
  );
  expect(reading.marks).toEqual([{ word: 1, kind: "misread", said: "mushuk" }]);
  let draft = reducer(newDraft("demo", student.id, "device", now.getTime()), {
    type: "passage",
    passage,
    targetWcpm: 60,
  });
  draft = reducer(draft, {
    type: "speech",
    speech: speechOf("vosk-uz-0.22", reading),
    proposals: reading.marks,
    lastWord: reading.lastWord!,
  });
  draft = reducer(draft, { type: "quizAttempt", index: 0, right: true });
  draft = reducer(draft, { type: "quizAttempt", index: 1, right: false });
  draft = reducer(draft, { type: "quizAttempt", index: 1, right: true });
  draft = reducer(draft, { type: "spelling", value: { written: "moshuk", expected: "mushuk" } });
  expect(() => toAssessment(draft, "uz")).toThrow();
  draft = reducer(draft, {
    type: "marks",
    marks: setSaid(acceptProposal([], reading.marks[0]), 1, "mushuga"),
  });
  draft = reducer(draft, { type: "answered", word: 1 });
  const store = createDemoStore(() => now);
  const saved = await store.saveAssessment(toAssessment(draft, "uz"));
  const result = (await store.listAssessments(student.id)).find((a) => a.id === saved.id)!;
  expect(result.passage.quizOutcomes).toEqual(["first", "hinted", null]);
  expect(reducer(draft, { type: "restart", now: now.getTime() }).quizOutcomes).toBeUndefined();
  expect(result.assessedAt).toEqual(now.toISOString());
  expect(result.passage.spelling?.written).toBe("moshuk");
  expect(result.marks).toEqual([{ word: 1, kind: "misread", said: "mushuga" }]);
  expect(score(result)).toMatchObject({ comprehension: 0.5, accuracy: 11 / 12, wordsRead: 12 });
  expect(score(result).wcpm).toBeCloseTo((11 * 60) / 11.7);
  expect(reducer(draft, { type: "restart", now: now.getTime() }).spelling).toBeUndefined();
});
