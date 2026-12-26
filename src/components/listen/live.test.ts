import { describe, expect, it } from "vitest";

import { isQuiet, strokePath } from "./live";
import { placeOf, placesToHear } from "./slices";

describe("the live row", () => {
  it("draws a dot for silence and a taller stroke for a louder moment", () => {
    expect(strokePath([0])).toBe("M2 21h.01");
    expect(strokePath([0.1])).toBe("M1 22l1.9 -7");
    expect(strokePath([1])).toBe("M1 22l5.4 -20");
  });

  it("speaks up after four unbroken seconds of quiet, and not after sound returns", () => {
    const quiet = Array<number>(20).fill(0.01);
    expect(isQuiet(quiet.slice(1))).toBe(false);
    expect(isQuiet([0.5, ...quiet])).toBe(true);
    expect(isQuiet([...quiet, 0.3])).toBe(false);
  });
});

describe("the sound of a place", () => {
  const timings = [{ start: 1, end: 1.5 }, null, { start: 2, end: 2.5 }, { start: 9, end: 9.5 }];

  it("plays a word with a little before and after", () => {
    expect(placeOf(timings, 2)).toEqual({ from: 1.4, to: 2.9 });
  });

  it("finds a word that was not heard between its neighbours", () => {
    expect(placeOf(timings, 1)).toEqual({ from: 0.9, to: 2.4 });
    expect(placeOf([null, null], 0)).toBeNull();
  });

  it("joins the places that touch, waits included", () => {
    expect(placesToHear(timings, [{ beforeWord: 3, seconds: 6.5 }], [1, 2])).toEqual([
      { from: expect.closeTo(0.9), to: 9.4 },
    ]);
  });
});
