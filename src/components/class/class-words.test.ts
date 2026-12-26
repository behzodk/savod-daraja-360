import { describe, expect, it } from "vitest";

import { classWords } from "./class-words";
import { demoData } from "@/lib/demo-data";
import type { Assessment, Student } from "@/lib/types";

const pupil = (id: string): Student => ({
  id,
  classId: "c",
  name: id,
  position: 1,
  note: "",
  archivedAt: null,
  createdAt: "2026-01-01T00:00:00Z",
});

const reading = (studentId: string, body: string, missed: number[]): Assessment => ({
  id: `a-${studentId}`,
  studentId,
  passage: { id: "t", title: "t", grade: 1, body, events: [], questions: [] },
  seconds: 60,
  lastWord: body.split(" ").length - 1,
  marks: missed.map((word) => ({ word, kind: "misread" })),
  retell: null,
  answers: [],
  targetWcpm: null,
  note: "",
  assessedAt: "2026-01-02T00:00:00Z",
});

describe("class words", () => {
  const two = [pupil("a"), pupil("b")];

  it("needs the same word from two pupils", () => {
    expect(classWords(two, [reading("a", "Katta uy", [0, 1]), reading("b", "uy bor", [])])).toEqual(
      [],
    );
    const found = classWords(two, [reading("a", "Katta uy", [1]), reading("b", "Uy katta.", [0])]);
    expect(found.map((w) => [w.key, w.pupils.map((p) => p.word)])).toEqual([["uy", [1, 0]]]);
  });

  it("counts a pupil once and leaves out pupils who are not present", () => {
    const latest = [reading("a", "uy va uy", [0, 2]), reading("b", "uy bor", [0])];
    expect(classWords(two, latest)[0].pupils).toHaveLength(2);
    expect(classWords([pupil("a")], latest)).toEqual([]);
  });

  it("keeps at most six, the most shared first", () => {
    const body = "bir ikki uch to‘rt besh olti yetti";
    const all = [0, 1, 2, 3, 4, 5, 6];
    const found = classWords(
      [...two, pupil("c")],
      [reading("a", body, all), reading("b", body, all), reading("c", body, [6])],
    );
    expect(found).toHaveLength(6);
    expect(found[0].key).toBe("yetti");
  });

  it("finds the shared words of the sample class", () => {
    const { students, assessments } = demoData(new Date("2026-12-26T06:00:00Z"));
    const latest = students.flatMap(
      (s) =>
        assessments
          .filter((a) => a.studentId === s.id)
          .sort((x, y) => y.assessedAt.localeCompare(x.assessedAt))[0] ?? [],
    );
    expect(classWords(students, latest).map((w) => [w.text, w.pupils.length])).toEqual([
      ["qavatli", 2],
      ["sekin", 2],
      ["to‘nkarib", 2],
    ]);
  });
});
