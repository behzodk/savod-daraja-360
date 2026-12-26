import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createReplay, keyPlaces, type ReplayState } from "./useReplay";

let now = 0;
let frames = new Map<number, () => void>();
let next = 0;

/** Lets `seconds` pass and draws one frame. */
function pass(seconds: number) {
  now += seconds * 1000;
  const due = [...frames.values()];
  frames = new Map();
  due.forEach((frame) => frame());
}

beforeEach(() => {
  now = 0;
  frames = new Map();
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("requestAnimationFrame", (f: () => void) => (frames.set(++next, f), next));
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
});
afterEach(() => vi.unstubAllGlobals());

const timings = [{ start: 1, end: 2 }, null, { start: 6, end: 7 }];

describe("the replay clock", () => {
  const start = () => {
    const replay = createReplay({ timings, pauses: [] }, () => undefined);
    let state!: ReplayState;
    replay.subscribe((s) => (state = s));
    return { replay, state: () => state };
  };

  it("runs on the true time, waits included, and comes to rest at the end", () => {
    const { replay, state } = start();
    expect(replay.from).toBeCloseTo(0.7);
    replay.play();
    pass(3);
    expect(state()).toMatchObject({ playing: true, active: true });
    expect(state().time).toBeCloseTo(3.7);
    pass(4);
    expect(state()).toMatchObject({ playing: false, active: false, time: replay.from });
    expect(frames.size).toBe(0);
  });

  it("goes twice as fast from where it is", () => {
    const { replay, state } = start();
    replay.play();
    pass(1);
    replay.setRate(2);
    pass(1);
    expect(state().time).toBeCloseTo(3.7);
  });

  it("jumps from one key place to the next", () => {
    const { replay, state } = start();
    replay.playParts([
      { from: 1, to: 2 },
      { from: 6, to: 7 },
    ]);
    pass(1.5);
    expect(state().time).toBe(6);
  });

  it("leaves no frame behind when destroyed", () => {
    const { replay } = start();
    replay.play();
    replay.destroy();
    expect(frames.size).toBe(0);
  });
});

describe("keyPlaces", () => {
  it("takes each wait and doubtful word with a little around it, joining overlaps", () => {
    expect(keyPlaces(timings, [{ beforeWord: 2, seconds: 4 }], [0, 1])).toEqual([
      { from: 0.4, to: 6.4 },
    ]);
    expect(keyPlaces(timings, [], [0, 2])).toEqual([
      { from: 0.4, to: 2.4 },
      { from: 5.4, to: 7.4 },
    ]);
  });
});
