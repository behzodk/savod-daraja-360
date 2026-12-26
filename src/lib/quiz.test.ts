import { describe, expect, it } from "vitest";
import { builtinPassages } from "./content";
import { quizFor, shuffle } from "./quiz";
import { score } from "./score";

describe("reading comprehension", () => {
  it.each(builtinPassages)("has one correct choice for every question in $title", (passage) => {
    const questions = quizFor(passage);
    expect(questions.length).toBe(passage.questions.length);
    for (const q of questions) {
      expect(q.hint.trim().length).toBeGreaterThan(10);
      expect(q.hint).not.toContain(q.answer);
      const options = shuffle(q.options);
      expect(new Set(options.map((o) => o.text)).size).toBe([2, 3, 3, 4][passage.grade - 1]);
      expect(options.filter((o) => o.correct).map((o) => o.text)).toEqual([q.answer]);
      if (passage.grade === 1) expect(options.every((o) => o.picture)).toBe(true);
    }
    const result = score({
      passage,
      answers: ["full", "no", null],
      retell: null,
      seconds: 40,
      marks: [],
      lastWord: 10,
      targetWcpm: null,
    });
    expect(result.comprehension).toBe(0.5);
    expect(result.comprehensionPossible).toBe(2);
  });
});
