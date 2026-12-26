import { describe, expect, it } from "vitest";
import { demoData } from "./demo-data";
import { recurringMissedWords, score, tokenize } from "./score";
import { describeStore } from "./store.contract";
import { createDemoStore } from "./store.demo";

describeStore("demo", () => createDemoStore());

const DAY = 24 * 60 * 60 * 1000;

describe("sample class", () => {
  const now = new Date("2026-03-10T06:00:00.000Z");
  const data = demoData(now);
  const of = (studentId: string) =>
    data.assessments
      .filter((a) => a.studentId === studentId)
      .sort((a, b) => b.assessedAt.localeCompare(a.assessedAt));

  it("is one grade 2 class of 14 pupils", () => {
    expect(data.classes).toHaveLength(1);
    expect(data.classes[0].grade).toBe(2);
    expect(data.students).toHaveLength(14);
    expect(new Set(data.students.map((s) => s.name)).size).toBe(14);
  });

  it("marks only words that were read, once each", () => {
    for (const a of data.assessments) {
      const words = tokenize(a.passage.body).length;
      expect(a.lastWord).toBeLessThan(words);
      expect(new Set(a.marks.map((m) => m.word)).size).toBe(a.marks.length);
      for (const m of a.marks) expect(m.word).toBeLessThanOrEqual(a.lastWord!);
      if (a.retell) expect(a.retell).toHaveLength(a.passage.events.length);
      expect(a.answers).toHaveLength(a.passage.questions.length);
    }
  });

  it("has pupils never heard, every focus and one without enough evidence", () => {
    const heard = data.students.filter((s) => of(s.id).length > 0);
    expect(data.students.length - heard.length).toBe(3);
    const focus = heard.map((s) => score(of(s.id)[0]).focus);
    for (const f of ["decoding", "fluency", "comprehension", "independent", null]) {
      expect(focus).toContain(f);
    }
  });

  it("has a pupil with words missed again and again", () => {
    const repeats = data.students.filter(
      (s) => of(s.id).length >= 3 && recurringMissedWords(of(s.id)).some((w) => w.times >= 3),
    );
    expect(repeats.length).toBeGreaterThan(0);
  });

  it("dates everything from now", () => {
    const later = demoData(new Date(now.getTime() + 30 * DAY));
    data.assessments.forEach((a, i) => {
      expect(Date.parse(a.assessedAt)).toBeLessThan(now.getTime());
      expect(Date.parse(later.assessments[i].assessedAt) - Date.parse(a.assessedAt)).toBe(30 * DAY);
    });
  });

  it("forgets changes when the store is made again", async () => {
    const [first] = data.students;
    const store = createDemoStore();
    await store.deleteStudent(first.id);
    await expect(createDemoStore().getStudent(first.id)).resolves.toMatchObject({ id: first.id });
  });
});
