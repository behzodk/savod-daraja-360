import { describe, expect, it } from "vitest";
import { activities, builtinPassages } from "./content";
import { tokenize } from "./score";
import { LIMITS } from "./types";

// o‘ and g‘ take U+2018, the tutuq belgisi U+2019. Anything else is a typing slip.
const WRONG_APOSTROPHE = /['`´ʻʼʹ′]/;
const STRAY_TURNED_COMMA = /(?<![oOgG])‘/;

function expectUzbek(text: string) {
  expect(text.trim()).not.toBe("");
  expect(text).not.toMatch(WRONG_APOSTROPHE);
  expect(text).not.toMatch(STRAY_TURNED_COMMA);
}

describe("built-in texts", () => {
  it("have unique kebab-case ids, three per grade", () => {
    const ids = builtinPassages.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    for (const grade of [1, 2, 3, 4]) {
      expect(builtinPassages.filter((p) => p.grade === grade)).toHaveLength(3);
    }
  });

  it.each(builtinPassages)("$id is within the limits", (p) => {
    expect(p.title.length).toBeLessThanOrEqual(LIMITS.title);
    expect(p.body.length).toBeLessThanOrEqual(LIMITS.body);
    expect(p.events.length).toBeGreaterThan(0);
    expect(p.events.length).toBeLessThanOrEqual(LIMITS.events);
    expect(p.questions.length).toBeGreaterThan(0);
    expect(p.questions.length).toBeLessThanOrEqual(LIMITS.questions);
    const lines = [...p.events, ...p.questions.flatMap((q) => [q.ask, q.answer])];
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(LIMITS.line);
    for (const text of [p.title, p.body, ...lines]) expectUzbek(text);
    expect(tokenize(p.body).length).toBeGreaterThanOrEqual(20);
  });
});

describe("activities", () => {
  it("have unique ids and cover every focus", () => {
    expect(new Set(activities.map((a) => a.id)).size).toBe(activities.length);
    for (const focus of ["decoding", "fluency", "comprehension", "independent"]) {
      expect(activities.some((a) => a.focus === focus)).toBe(true);
    }
  });

  it.each(activities)("$id is complete in both languages", (a) => {
    expectUzbek(a.title.uz);
    expect(a.title.en.trim()).not.toBe("");
    expect(a.minutes).toBeGreaterThan(0);
    expect(a.steps.uz.length).toBeGreaterThan(0);
    expect(a.steps.en).toHaveLength(a.steps.uz.length);
    a.steps.uz.forEach(expectUzbek);
  });
});
