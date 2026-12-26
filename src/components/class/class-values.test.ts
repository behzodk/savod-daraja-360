import { describe, expect, it } from "vitest";
import { classChanged, classErrors, parseTarget } from "./class-values";

describe("class form", () => {
  it("accepts an empty target and refuses anything but 1 to 180", () => {
    expect(parseTarget("  ")).toBeNull();
    expect(parseTarget(" 60 ")).toBe(60);
    for (const bad of ["0", "181", "1.5", "-3", "abc", "1e2"]) expect(parseTarget(bad)).toBe("bad");
  });

  it("needs a name within the limit and a grade", () => {
    expect(classErrors({ name: " ", grade: null, target: "" })).toEqual(["name", "grade"]);
    expect(classErrors({ name: "a".repeat(41), grade: 2, target: "x" })).toEqual([
      "name",
      "target",
    ]);
    expect(classErrors({ name: "2-B", grade: 2, target: "" })).toEqual([]);
  });
});

describe("classChanged", () => {
  const saved = { name: "2-B", grade: 2, targetWcpm: null };
  const same = { name: "2-B ", grade: 2 as const, target: "" };
  it("sees only real changes", () => {
    expect(classChanged(saved, same)).toBe(false);
    expect(classChanged(saved, { ...same, name: "2-V" })).toBe(true);
    expect(classChanged(saved, { ...same, target: "40" })).toBe(true);
  });
});
