import { describe, expect, it } from "vitest";
import { noFocusReason, pickActivity, previousOf, ratePoint } from "./record";
import { demoData } from "@/lib/demo-data";
import { score, tokenize } from "@/lib/score";

const { assessments } = demoData(new Date("2026-12-25T06:00:00Z"));
const at = (day: number, id: string) => ({
  ...assessments[0],
  id,
  marks: [0, 2, 4, 6, 8, 10].map((word) => ({ word, kind: "misread" as const })),
  assessedAt: `2026-12-${String(day).padStart(2, "0")}T06:00:00.000Z`,
});

describe("record", () => {
  it("does not offer the activity of the previous record again", () => {
    const history = [at(3, "c"), at(2, "b"), at(1, "a")];
    const ids = history.map((a) => pickActivity(a, history)!.id);
    expect(score(history[0]).focus).toBe("decoding");
    expect(ids[1]).not.toBe(ids[2]);
    expect(ids[0]).not.toBe(ids[1]);
    expect(previousOf(history[0], history)?.id).toBe("b");
    expect(previousOf(history[2], history)).toBeUndefined();
  });

  it("offers no activity without a focus", () => {
    const empty = { ...at(1, "a"), lastWord: null, marks: [] };
    expect(pickActivity(empty, [empty])).toBeUndefined();
  });

  it("leaves an impossible time out of comparisons", () => {
    expect(ratePoint({ ...assessments[0], seconds: 1 })).toBeNull();
    expect(ratePoint({ ...assessments[0], seconds: 0 })).toBeNull();
  });

  // Every number on a record is a count of the teacher's marks over the words read.
  it("has numbers that follow from the marks, for every sample record", () => {
    for (const a of assessments) {
      const s = score(a);
      const read = a.lastWord === null ? 0 : a.lastWord + 1;
      const marked = a.marks.filter((m) => m.word < read);
      const errors = marked.filter((m) => m.kind !== "self-corrected").length;
      expect(s.wordsRead).toBe(read);
      expect(s.correct).toBe(read - errors);
      expect(s.missed.map((m) => m.text)).toEqual(
        marked
          .filter((m) => m.kind !== "self-corrected")
          .map((m) => tokenize(a.passage.body)[m.word].text),
      );
      const points =
        (a.retell?.filter(Boolean).length ?? 0) +
        a.answers.reduce((sum, x) => sum + (x === "full" ? 1 : x === "partial" ? 0.5 : 0), 0);
      expect(s.comprehensionPoints).toBe(points);
    }
  });
});

describe("noFocusReason", () => {
  const a = assessments[0];
  // Read to the end with no errors, everything answered: only the target can be missing.
  const strong = {
    ...a,
    marks: [],
    lastWord: tokenize(a.passage.body).length - 1,
    seconds: 90,
    retell: a.passage.events.map(() => true),
    answers: a.passage.questions.map(() => "full" as const),
    targetWcpm: null,
  };

  it("says that the class has no target", () => {
    expect(noFocusReason(strong, null, "en")).toBe(
      "The class has no target, so pace was not judged.",
    );
  });

  it("does not say so once the class has one", () => {
    expect(noFocusReason(strong, 40, "en")).toContain("at the last session");
  });

  it("says nothing when there is a focus", () => {
    expect(noFocusReason({ ...strong, targetWcpm: 1 }, 1, "en")).toBeNull();
  });
});
