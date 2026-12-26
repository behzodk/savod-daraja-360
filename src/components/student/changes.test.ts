import { describe, expect, it } from "vitest";

import { changes, defaultPair, rhythmOf } from "./changes";
import { demoData } from "@/lib/demo-data";

const { students, assessments } = demoData(new Date("2026-12-25T06:00:00Z"));
const of = (name: string) => {
  const id = students.find((s) => s.name === name)!.id;
  return assessments.filter((a) => a.studentId === id).reverse();
};
const pair = (name: string) => {
  const list = of(name);
  return defaultPair(list)!.map((id) => list.find((a) => a.id === id)!);
};

describe("comparison of two readings", () => {
  it("takes Bekzod's two readings of one text, not the newest two", () => {
    const [earlier, later] = pair("Bekzod");
    expect(earlier.passage.id).toBe("akmal");
    expect(later.passage.id).toBe("akmal");
    const words = (list: { text: string }[]) => list.map((m) => m.text);
    const found = changes(earlier, later);
    expect(words(found.gone)).toEqual(["piyoda", "yana"]);
    expect(words(found.still)).toHaveLength(4);
    expect(words(found.only)).toEqual(["esa", "chiqishdan"]);
  });

  it("can race Nigora's two readings", () => {
    expect(pair("Nigora").every((a) => rhythmOf(a))).toBe(true);
  });

  it("races only as far as each child read", () => {
    const [, later] = pair("Nigora");
    expect(rhythmOf({ ...later, lastWord: 4 })!.timings).toHaveLength(5);
  });

  it("claims no word was read where nobody can have listened", () => {
    const [earlier, later] = pair("Bekzod");
    expect(changes(earlier, { ...later, seconds: 3 }).gone).toEqual([]);
  });

  it("leaves words the later reading never reached out of the gains", () => {
    const [earlier, later] = pair("Bekzod");
    expect(changes(earlier, { ...later, lastWord: 2 }).gone).toEqual([]);
  });
});
