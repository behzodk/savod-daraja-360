/** Every screen concludes what the result page concludes: nothing, where nobody can have listened. */
import { describe, expect, it } from "vitest";

import { registerRows } from "./pupils";
import { offerTexts } from "@/components/listen/offer";
import { demoData } from "@/lib/demo-data";

const { students, assessments } = demoData(new Date("2026-12-25T06:00:00Z"));
const assessment = assessments[0];
const words = assessment.passage.body.split(/\s+/).length;
// The whole text in two seconds, half of it marked.
const impossible = {
  ...assessment,
  speech: undefined,
  seconds: 2,
  lastWord: words - 1,
  marks: Array.from({ length: words >> 1 }, (_, word) => ({ word, kind: "skipped" as const })),
};

describe("an impossible time", () => {
  it("gives the class page no conclusion", () => {
    const pupil = students.find((s) => s.id === impossible.studentId)!;
    const [row] = registerRows([pupil], [impossible]);
    expect(row.result!.score).toMatchObject({ focus: null, accuracy: null, wcpm: null });
  });

  it("does not make the text too hard", () => {
    const { passage } = impossible;
    const offered = offerTexts(2, [], [{ ...passage, id: "g1", grade: 1 }], [impossible]);
    expect(offered.some((o) => o.easier)).toBe(false);
  });
});
