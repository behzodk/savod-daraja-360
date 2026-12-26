import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { builtinPassages } from "./content";
import {
  clearDraft,
  draftKey,
  draftWriter,
  elapsedAt,
  hasObservations,
  loadDraft,
  needsListening,
  newDraft,
  reducer,
  saveDraft,
  settle,
  toAssessment,
  type DraftAction,
} from "./draft";
import { createDemoStore } from "./store.demo";
import { StoreError } from "./store";
import type { Draft, Speech } from "./types";

function memory(): Storage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
    clear: () => map.clear(),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

let local: Storage;
let session: Storage;
beforeEach(() => {
  local = memory();
  session = memory();
  vi.stubGlobal("window", { localStorage: local, sessionStorage: session });
});
afterEach(() => vi.unstubAllGlobals());

const T = Date.parse("2026-03-02T05:00:00Z");
const passage = builtinPassages[0];
const run = (draft: Draft, ...actions: DraftAction[]) => actions.reduce(reducer, draft);
const reading = (studentId = "pupil") =>
  run(
    newDraft("app", studentId, "paper", T),
    { type: "passage", passage, targetWcpm: 40 },
    { type: "step", step: "read" },
    { type: "start", now: T },
  );

describe("the clock", () => {
  it("counts across pauses and ignores the paused time", () => {
    let d = reading();
    expect(elapsedAt(d, T + 10_000)).toBe(10_000);
    d = run(d, { type: "pause", at: T + 10_000 });
    expect(elapsedAt(d, T + 500_000)).toBe(10_000);
    d = run(d, { type: "resume", now: T + 500_000 });
    expect(elapsedAt(d, T + 505_000)).toBe(15_000);
    expect(d.pauses).toBe(1);
  });

  it("stays right when the tab was throttled: it reads the time, it does not add ticks", () => {
    expect(elapsedAt(reading(), T + 90_000)).toBe(90_000);
  });

  it("is paused at the moment the page was hidden", () => {
    const d = run(reading(), { type: "pause", at: T + 12_000 });
    expect(elapsedAt(d, T + 600_000)).toBe(12_000);
  });

  it("comes back from a reload paused, with the time up to the last write", () => {
    saveDraft("u", settle(reading(), T + 8000));
    const loaded = loadDraft("app", "u", "pupil", T + 60_000)!;
    expect(loaded.wasRunning).toBe(true);
    expect(loaded.draft.runningSince).toBeNull();
    expect(elapsedAt(loaded.draft, T + 60_000)).toBe(8000);
  });
});

describe("storage", () => {
  const marked = () =>
    run(reading(), { type: "marks", marks: [{ word: 1, kind: "misread", said: "mush" }] });

  it("round trips, keyed by teacher and pupil, and holds no name", () => {
    saveDraft("u", marked(), true);
    const loaded = loadDraft("app", "u", "pupil", T)!;
    expect(loaded.draft.marks).toEqual(marked().marks);
    expect(loaded.recorded).toBe(true);
    expect(loadDraft("app", "someone-else", "pupil", T)).toBeNull();
    expect(local.getItem(draftKey("u", "pupil"))).not.toContain("blob");
  });

  it("uses session storage in the demo", () => {
    saveDraft(
      "demo",
      run(newDraft("demo", "p", "paper", T), { type: "passage", passage, targetWcpm: null }),
    );
    expect(session.length).toBe(1);
    expect(local.length).toBe(0);
  });

  it("still says the clock was interrupted after a second reload", () => {
    saveDraft("u", run(reading(), { type: "start", now: T }));
    const first = loadDraft("app", "u", "pupil", T + 500)!;
    expect(first.wasRunning).toBe(true);
    // What the hook writes as soon as it has loaded: the clock stopped, the reason kept.
    saveDraft("u", first.draft, first.recorded, first.wasRunning);
    expect(loadDraft("app", "u", "pupil", T + 900)!.wasRunning).toBe(true);
  });

  it("drops a draft older than a day", () => {
    saveDraft("u", marked());
    expect(loadDraft("app", "u", "pupil", T + 25 * 3600_000)).toBeNull();
    expect(local.length).toBe(0);
  });

  it("drops corrupt and invalid drafts", () => {
    local.setItem(draftKey("u", "pupil"), "{oops");
    expect(loadDraft("app", "u", "pupil", T)).toBeNull();
    local.setItem(draftKey("u", "pupil"), JSON.stringify({ ...marked(), step: "nowhere" }));
    expect(loadDraft("app", "u", "pupil", T)).toBeNull();
    expect(local.length).toBe(0);
  });

  it("carries on in memory when storage is blocked", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("blocked");
      },
    });
    expect(() => saveDraft("u", marked())).not.toThrow();
    expect(loadDraft("app", "u", "pupil", T)).toBeNull();
    expect(() => clearDraft("app", "u", "pupil")).not.toThrow();
  });
});

describe("the session", () => {
  it("clears what belonged to the old text when another is chosen", () => {
    const d = run(reading(), { type: "marks", marks: [{ word: 0, kind: "skipped" }] });
    expect(hasObservations(d)).toBe(true);
    const other = run(d, { type: "passage", passage: builtinPassages[1], targetWcpm: 40 });
    expect(other.marks).toEqual([]);
    expect(other.elapsedMs).toBe(0);
    expect(other.answers).toEqual(builtinPassages[1].questions.map(() => null));
    expect(run(d, { type: "passage", passage, targetWcpm: 40 }).marks).toHaveLength(1);
  });

  it("saves only what counts, with the pauses noted once", () => {
    const d = run(
      reading(),
      { type: "pause", at: T + 20_000 },
      { type: "resume", now: T + 30_000 },
      { type: "pause", at: T + 40_000 },
      {
        type: "marks",
        marks: [
          { word: 2, kind: "skipped" },
          { word: 9, kind: "misread" },
        ],
      },
      { type: "lastWord", word: 5 },
    );
    const a = toAssessment(d, "en", T + 100_000);
    expect(a).toMatchObject({ id: d.id, seconds: 30, lastWord: 5, retell: null });
    expect(a.marks).toEqual([{ word: 2, kind: "skipped" }]);
    expect(a.note).toBe("The reading was paused 1 times.");
    expect(toAssessment(d, "en", T + 200_000)).toEqual(a);
  });

  it("saves a child who could not start with no last word", () => {
    const d = run(reading(), { type: "lastWord", word: -1 });
    expect(toAssessment(d, "uz", T).lastWord).toBeNull();
  });

  it("makes one result when saved twice", async () => {
    const store = createDemoStore();
    const [cls] = await store.listClasses();
    const [pupil] = await store.listStudents(cls.id);
    const before = (await store.listAssessments(pupil.id)).length;
    const d = run(
      reading(pupil.id),
      { type: "pause", at: T + 30_000 },
      { type: "lastWord", word: 9 },
    );
    await store.saveAssessment(toAssessment(d, "uz"));
    await store.saveAssessment(toAssessment(d, "uz"));
    expect(await store.listAssessments(pupil.id)).toHaveLength(before + 1);
  });

  it("keeps the draft when saving fails", async () => {
    const d = run(reading("nobody"), { type: "lastWord", word: 9 });
    saveDraft("u", d);
    const stored = local.getItem(draftKey("u", "nobody"));
    await expect(createDemoStore().saveAssessment(toAssessment(d, "uz"))).rejects.toThrow(
      StoreError,
    );
    expect(local.getItem(draftKey("u", "nobody"))).toBe(stored);
    expect(d.lastWord).toBe(9);
  });
});

describe("another reading, another tab, another wording", () => {
  const marked = () =>
    run(
      reading(),
      { type: "marks", marks: [{ word: 1, kind: "skipped" }] },
      { type: "lastWord", word: 4 },
    );

  it("starts a repeated reading without the first one’s marks and last word", () => {
    expect(run(marked(), { type: "restart", now: T + 5000 })).toMatchObject({
      marks: [],
      lastWord: null,
      elapsedMs: 0,
    });
  });

  it("clears the marks when the body of the chosen text was edited", () => {
    const edited = { ...passage, body: `Bir kuni ${passage.body}` };
    const d = run(marked(), { type: "passage", passage: edited, targetWcpm: 40 });
    expect(d.marks).toEqual([]);
    expect(d.lastWord).toBeNull();
  });

  const key = draftKey("u", "pupil");

  it.each([
    { key, newValue: null },
    { key: null, newValue: null },
  ])("stops writing once another tab has removed the draft (%o)", (event) => {
    const writer = draftWriter("app", "u", "pupil");
    expect(writer.write(marked(), false, false)).toBe(true);
    local.removeItem(key);
    expect(writer.removed(event)).toBe(true);
    expect(writer.write(marked(), false, false)).toBe(false);
    expect(local.getItem(key)).toBeNull();
  });

  it("does not bring it back even if the event has not arrived yet", () => {
    saveDraft("u", marked());
    const writer = draftWriter("app", "u", "pupil", true);
    clearDraft("app", "u", "pupil");
    expect(writer.write(marked(), false, false)).toBe(false);
    expect(local.getItem(key)).toBeNull();
  });

  it("ignores other keys, and removals before it has stored anything", () => {
    const writer = draftWriter("app", "u", "pupil");
    expect(writer.removed({ key, newValue: null })).toBe(false);
    writer.write(marked(), false, false);
    expect(writer.removed({ key: "lang", newValue: null })).toBe(false);
    expect(writer.removed({ key, newValue: "{}" })).toBe(false);
    expect(writer.open()).toBe(true);
  });
});

describe("word timings in a session", () => {
  const speech = {
    model: "scribe_v2",
    timings: [{ start: 0.1, end: 0.5 }, null],
    repeats: [{ word: 0, said: "bir", start: null, end: null }],
    pauses: [{ beforeWord: 1, seconds: 2 }],
  };
  const passage = {
    id: "t",
    title: "T",
    grade: 1 as const,
    body: "Bir ikki.",
    events: [],
    questions: [],
  };
  const timed = () =>
    reducer(reducer(newDraft("demo", "s"), { type: "passage", passage, targetWcpm: null }), {
      type: "speech",
      speech,
    });

  it("goes into the saved result and survives a reload", () => {
    expect(toAssessment(timed(), "uz").speech).toEqual(speech);
    saveDraft("u", timed());
    expect(loadDraft("demo", "u", "s")!.draft.speech).toEqual(speech);
    saveDraft("u", newDraft("demo", "s"));
    const plain = loadDraft("demo", "u", "s")!.draft;
    expect(plain).not.toHaveProperty("speech");
  });

  it("keeps the teacher's time over the timings, whichever came first", () => {
    const edit = { type: "seconds", seconds: 9 } as const;
    const flagged = { ...speech, timeByTeacher: true };
    const after = reducer(timed(), edit);
    expect(after.speech).toEqual(flagged);
    // Timings that arrive after the edit, or again after a second search.
    expect(reducer(after, { type: "speech", speech }).speech).toEqual(flagged);
    saveDraft("u", after);
    const loaded = loadDraft("demo", "u", "s")!.draft;
    expect(loaded.speech).toEqual(flagged);
    expect(reducer(loaded, { type: "speech", speech }).speech).toEqual(flagged);
  });

  it("forgets the teacher's time when there is new reading", () => {
    const again = reducer(reducer(timed(), { type: "seconds", seconds: 9 }), {
      type: "restart",
      now: 1,
    });
    expect(reducer(again, { type: "speech", speech }).speech).toEqual(speech);
  });

  it.each([
    { type: "start", now: 1 },
    { type: "resume", now: 1 },
    { type: "restart", now: 1 },
    { type: "passage", passage: { ...passage, id: "u", body: "Uch." }, targetWcpm: null },
  ] as const)("is dropped when there is new reading: $type", (action) => {
    expect(reducer(timed(), action).speech).toBeUndefined();
  });
});

describe("the rhythm of a reading started again", () => {
  it("keeps every speech field across a reload", () => {
    const speech: Required<Speech> = {
      model: "m",
      timings: [{ start: 30, end: 31 }, null],
      repeats: [],
      pauses: [{ beforeWord: 1, seconds: 2 }],
      restartedFrom: 0.5,
      timeByTeacher: true,
    };
    saveDraft("u", run(reading(), { type: "speech", speech }));
    expect(loadDraft("app", "u", "pupil", T)!.draft.speech).toEqual(speech);
  });
});

describe("review before scoring", () => {
  it("keeps the detected end and blocks unreviewed words even after a reload", () => {
    const draft = run(
      reading(),
      { type: "pause", at: T + 15_000 },
      {
        type: "speech",
        speech: undefined,
        lastWord: 8,
        proposals: [{ word: 2, kind: "skipped" }],
      },
    );
    saveDraft("u", draft);
    const restored = loadDraft("app", "u", "pupil", T + 16_000)!.draft;
    expect(restored.lastWord).toBe(8);
    expect(() => toAssessment(restored, "uz")).toThrow("Review flagged words");
    const shorter = run(restored, { type: "lastWord", word: 1 });
    expect(toAssessment(shorter, "uz").lastWord).toBe(1);
    const checked = run(restored, { type: "answered", word: 2 });
    expect(toAssessment(checked, "uz").lastWord).toBe(8);
  });
});

describe("a reading nobody has checked", () => {
  const read = (over: Partial<Draft>): Draft => ({
    ...newDraft("demo", "s", "device", T),
    lastWord: 2,
    ...over,
  });
  const placed = (words: number): Speech => ({
    model: "m",
    timings: Array.from({ length: 5 }, (_, i) => (i < words ? { start: i, end: i + 1 } : null)),
    repeats: [],
    pauses: [],
  });

  it("must be listened to unless every word was placed or marked", () => {
    expect(needsListening(read({}))).toBe(true);
    expect(needsListening(read({ speech: placed(3) }))).toBe(false);
    // The teacher moved the end past what the analysis heard.
    expect(needsListening(read({ speech: placed(2) }))).toBe(true);
    expect(needsListening(read({ speech: placed(2), marks: [{ word: 2, kind: "skipped" }] }))).toBe(
      false,
    );
  });

  it("does not hold up paper, where the teacher marks while listening, or an empty reading", () => {
    expect(needsListening(read({ setup: "paper" }))).toBe(false);
    expect(needsListening(read({ lastWord: -1 }))).toBe(false);
    expect(needsListening(read({ lastWord: null }))).toBe(false);
  });
});
