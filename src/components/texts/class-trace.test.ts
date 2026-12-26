import { describe, expect, it } from "vitest";

import { classTrace, isLong } from "./class-trace";
import { builtinPassages } from "@/lib/content";
import { demoData } from "@/lib/demo-data";

const { students, assessments } = demoData(new Date("2026-12-26T06:00:00Z"));
const latest = students.flatMap(
  (s) =>
    assessments
      .filter((a) => a.studentId === s.id)
      .sort((x, y) => y.assessedAt.localeCompare(x.assessedAt))[0] ?? [],
);
const text = (id: string) => builtinPassages.find((p) => p.id === id)!;

describe("class trace", () => {
  it("counts only the latest readings of this very text", () => {
    const trace = classTrace(text("temur-lift"), students, latest)!;
    expect(trace.pupils).toBe(5);
    expect([...trace.words.values()]).toContainEqual(["Bekzod", "Kamola"]);
  });

  it("is absent with one reader, or when the text has changed", () => {
    expect(classTrace(text("nodir-olma"), students, latest)).toBeNull();
    const edited = { ...text("temur-lift"), body: `${text("temur-lift").body} Yana.` };
    expect(classTrace(edited, students, latest)).toBeNull();
  });

  it("calls a word of nine letters long, apostrophes not counted", () => {
    expect(isLong("maktabimiz")).toBe(true);
    expect(isLong("o‘qituvchi")).toBe(true);
    expect(isLong("to‘nkarib")).toBe(false);
  });
});
