import { describe, expect, it } from "vitest";
import { demoData } from "./demo-data";
import { score } from "./score";
import type { Student } from "./types";
import { dueAreAway, nextTurn, tashkentDay, upNext } from "./up-next";

const now = new Date("2026-12-25T06:00:00Z");
const data = demoData(now);
const latestOf = () => {
  const map = new Map<string, (typeof data.assessments)[number]>();
  for (const a of [...data.assessments].sort((x, y) => y.assessedAt.localeCompare(x.assessedAt))) {
    if (!map.has(a.studentId)) map.set(a.studentId, a);
  }
  return [...map.values()];
};
const names = (list: { student: Student }[]) => list.map((e) => e.student.name);

describe("up next", () => {
  const latest = latestOf();
  const unheard = data.students.filter((s) => !latest.some((a) => a.studentId === s.id));

  it("on day one takes the first five of the register", () => {
    expect(names(upNext([...data.students].reverse(), [], now))).toEqual(
      names(data.students.slice(0, 5).map((student) => ({ student }))),
    );
  });

  it("puts never-heard pupils first, in register order", () => {
    const list = upNext(data.students, latest, now);
    expect(list).toHaveLength(5);
    expect(names(list).slice(0, unheard.length)).toEqual(unheard.map((s) => s.name));
    expect(list.slice(0, unheard.length).every((e) => e.days === null)).toBe(true);
  });

  it("then pupils with a focus after 14 days, then independent readers after 42, oldest first", () => {
    const heard = data.students.filter((s) => latest.some((a) => a.studentId === s.id));
    // Fewer than five never-heard pupils in the way.
    const list = upNext(heard, latest, now);
    const rows = list.map((e) => {
      const a = latest.find((x) => x.studentId === e.student.id)!;
      return { days: e.days!, independent: score(a).focus === "independent" };
    });
    for (const row of rows) expect(row.days).toBeGreaterThanOrEqual(row.independent ? 42 : 14);
    const firstIndependent = rows.findIndex((r) => r.independent);
    if (firstIndependent >= 0) {
      expect(rows.slice(firstIndependent).every((r) => r.independent)).toBe(true);
    }
    const focus = rows.filter((r) => !r.independent).map((r) => r.days);
    expect(focus).toEqual([...focus].sort((a, b) => b - a));
  });

  it("leaves out pupils who are away today or archived, and fills the place", () => {
    const [first, second] = data.students;
    const students = data.students.map((s) =>
      s.id === second.id ? { ...s, archivedAt: now.toISOString() } : s,
    );
    const list = upNext(students, [], now, new Set([first.id]));
    expect(list).toHaveLength(5);
    expect(list.map((e) => e.student.id)).not.toContain(first.id);
    expect(list.map((e) => e.student.id)).not.toContain(second.id);
  });

  it("counts calendar days in Tashkent", () => {
    const [student] = data.students;
    const result = { ...latest[0], studentId: student.id, marks: [], targetWcpm: null };
    // 23:00 on 10 December in Tashkent, asked at 01:00 on 24 December.
    const at = { ...result, assessedAt: "2026-12-10T18:00:00Z" };
    const [entry] = upNext([student], [at], new Date("2026-12-23T20:00:00Z"));
    expect(entry?.days).toBe(14);
    expect(tashkentDay(new Date("2026-12-23T20:00:00Z"))).toBe("2026-12-24");
    expect(tashkentDay(nextTurn([student], [at])!)).toBe("2026-12-24");
  });

  it("is empty when everyone was heard recently, and says when the next turn is", () => {
    const fresh = data.students.map((s) => ({
      ...latest[0],
      studentId: s.id,
      assessedAt: now.toISOString(),
    }));
    expect(upNext(data.students, fresh, now)).toEqual([]);
    expect(nextTurn(data.students, fresh)!.getTime()).toBeGreaterThan(now.getTime());
    expect(nextTurn(data.students, [])).toBeNull();
  });
});

describe("dueAreAway", () => {
  const latest = latestOf();
  const unheard = data.students.filter((s) => !latest.some((a) => a.studentId === s.id));
  const recent = latest.map((a) => ({ ...a, assessedAt: now.toISOString() }));

  it("is true when the only unheard pupils are away", () => {
    const away = new Set(unheard.map((s) => s.id));
    expect(dueAreAway(data.students, recent, now, away)).toBe(true);
  });

  it("is false when nobody is due, or somebody due is here", () => {
    const heard = data.students.filter((s) => !unheard.includes(s));
    expect(dueAreAway(heard, recent, now, new Set([heard[0].id]))).toBe(false);
    expect(dueAreAway(data.students, recent, now, new Set([unheard[0].id]))).toBe(false);
  });
});
