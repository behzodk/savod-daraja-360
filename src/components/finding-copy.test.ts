import { describe, expect, it } from "vitest";

import { findingTitle, findingWhy } from "./finding-copy";
import { score } from "@/lib/score";
import type { Observation } from "@/lib/types";

const body = Array.from({ length: 28 }, (_, i) => `so${i}`).join(" ");
const observation: Observation = {
  passage: { id: "x", title: "x", grade: 2, body, events: ["a", "b", "c"], questions: [] },
  seconds: 40,
  lastWord: 27,
  marks: [
    { word: 0, kind: "misread" },
    { word: 1, kind: "misread" },
    { word: 2, kind: "skipped" },
  ],
  retell: null,
  answers: [],
  targetWcpm: 40,
};

describe("finding copy", () => {
  it("mentions pace and understanding only when both were measured", () => {
    const borderline = { ...observation, targetWcpm: 30, marks: observation.marks.slice(0, 2) }; // 26 of 28
    const full = score({ ...borderline, retell: [true, true, true] });
    expect(full.reason).toBe("accuracy-borderline");
    expect(findingWhy(full, 30, "en")).toContain("not the main problem");
    for (const gap of [{ seconds: 0, retell: [true, true, true] }, { retell: null }]) {
      const result = score({ ...borderline, ...gap });
      expect(result.reason).toBe("accuracy-borderline");
      expect(findingWhy(result, 30, "en")).not.toContain("not the main problem");
      expect(findingWhy(result, 30, "uz")).not.toContain("asosiy muammo emas");
    }
  });

  it("never rounds a percentage up to the threshold", () => {
    const result = score(observation); // 25 of 28 = 89.28%
    expect(result.reason).toBe("accuracy-low");
    expect(findingWhy(result, 40, "en")).toContain("Accuracy is 89% and the threshold is 90%");
    expect(findingTitle(result.reason, "uz")).toBe(
      "Hozir so‘zlarni to‘g‘ri o‘qish ustida ishlash kerak",
    );
  });
});
