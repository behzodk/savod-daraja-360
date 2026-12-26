import { describe, expect, it } from "vitest";

import { offerTexts } from "./offer";
import { builtinPassages } from "@/lib/content";
import { tokenize } from "@/lib/score";
import type { Assessment, Passage } from "@/lib/types";

const read = (passage: Passage, day: number, errors = 0): Assessment => ({
  id: String(day),
  studentId: "p",
  passage,
  seconds: 60,
  lastWord: tokenize(passage.body).length - 1,
  marks: Array.from({ length: errors }, (_, word) => ({ word, kind: "skipped" })),
  retell: null,
  answers: [],
  targetWcpm: 40,
  note: "",
  assessedAt: `2026-03-0${day}T05:00:00.000Z`,
});

const grade2 = builtinPassages.filter((p) => p.grade === 2);
const ids = (list: ReturnType<typeof offerTexts>) => list.map((o) => o.passage.id);

describe("offerTexts", () => {
  it("offers three of the class grade, unread first", () => {
    const list = offerTexts(2, [], builtinPassages, [read(grade2[0], 1)]);
    expect(ids(list)).toEqual([grade2[1].id, grade2[2].id, grade2[0].id]);
    expect(list[2].readAt).toBeDefined();
  });

  it("adds an easier one after a text that was too hard", () => {
    const list = offerTexts(2, [], builtinPassages, [read(grade2[0], 1, 20)]);
    expect(list).toHaveLength(3);
    expect(list[0]).toMatchObject({ easier: true, passage: { grade: 1 } });
  });

  it("has nothing easier below grade 1", () => {
    const first = builtinPassages[0];
    const list = offerTexts(1, [], builtinPassages, [read(first, 1, 20)]);
    expect(list.every((o) => o.passage.grade === 1)).toBe(true);
  });
});
