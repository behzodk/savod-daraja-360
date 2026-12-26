import { describe, expect, it } from "vitest";

import { parentStory } from "./parent";
import { pickActivity, verdict } from "./record";
import { demoData } from "@/lib/demo-data";
import { score } from "@/lib/score";

const { students, assessments } = demoData(new Date("2026-12-25T06:00:00Z"));
const last = (name: string) => {
  const id = students.find((s) => s.name === name)!.id;
  return assessments.filter((a) => a.studentId === id).at(-1)!;
};

describe("parent view", () => {
  it("shows no percentage or target for any sample pupil", () => {
    for (const assessment of assessments) {
      const { facts, task } = parentStory("Ali", assessment);
      expect([...facts, task].join(" ")).not.toMatch(/%|maqsad/);
    }
  });

  it("says a child waited only where a recording shows it", () => {
    expect(parentStory("Nigora", last("Nigora")).timed).toBe(true);
    expect(parentStory("Bekzod", last("Bekzod")).facts.join()).not.toContain("Sariq");
  });

  it("draws no conclusion from an impossible time, even with proven errors", () => {
    const fast = { ...last("Bekzod"), seconds: 3 };
    expect(score(fast).focus).toBe("decoding");
    expect(verdict(score(fast))).toMatchObject({ focus: null, accuracy: null, wcpm: null });
    expect(pickActivity(fast, [fast])).toBeUndefined();
    const story = parentStory("Bekzod", fast);
    expect(story.task).toContain("ma’lumot yetmadi");
    expect(story.words).toEqual([]);
  });
});
