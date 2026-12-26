import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnalysisStatus } from "./Analysis";
import { render } from "./hooks.harness";
import { useErrorSearch } from "./useErrorSearch";
import { createReplay, useReplay } from "@/components/passage/useReplay";
import { draftKey, loadDraft, newDraft, reducer, saveDraft } from "@/lib/draft";
import { useRecorder, type Recording } from "@/lib/recorder";
import { transcribe } from "@/lib/speech.functions";

vi.mock("react", async (real) => ({
  ...(await real<object>()),
  ...(await import("./hooks.harness")).hooks,
}));
vi.mock("@/lib/i18n", () => {
  const t = (_uz: string, en: string) => en;
  return { useT: () => t, useLang: () => ({ lang: "en", setLang: () => undefined }) };
});
vi.mock("@/lib/speech.functions", () => ({ transcribe: vi.fn(), speechAvailable: vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

describe("unanswered proposals", () => {
  const passage = {
    id: "t",
    title: "T",
    grade: 1 as const,
    body: "Bir ikki uch.",
    events: [],
    questions: [],
  };
  const speech = { model: "m", timings: [null, null, null], repeats: [], pauses: [] };
  const proposals = [
    { word: 0, kind: "skipped" as const },
    { word: 2, kind: "misread" as const, said: "uy" },
  ];
  const analysed = () =>
    reducer(reducer(newDraft("demo", "s"), { type: "passage", passage, targetWcpm: null }), {
      type: "speech",
      speech,
      proposals,
    });
  const storage = () => {
    const items = new Map<string, string>();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (k: string) => items.get(k) ?? null,
        setItem: (k: string, v: string) => void items.set(k, v),
        removeItem: (k: string) => void items.delete(k),
      },
    });
    return items;
  };
  const reload = () => loadDraft("demo", "u", "s")!.draft;

  it("survive a reload, and the answered ones stay answered", () => {
    storage();
    saveDraft("u", analysed());
    expect(reload().proposals).toEqual(proposals);
    saveDraft("u", reducer(reload(), { type: "answered", word: 0 }));
    expect(reload().proposals).toEqual([proposals[1]]);
    expect(reducer(reload(), { type: "answered" })).not.toHaveProperty("proposals");
    // A corrected time does not lose them.
    expect(reducer(reload(), { type: "seconds", seconds: 9 }).proposals).toEqual([proposals[1]]);
  });

  it.each([
    { type: "resume", now: 1 },
    { type: "restart", now: 1 },
    { type: "speech", speech: undefined },
    { type: "passage", passage: { ...passage, body: "To‘rt." }, targetWcpm: null },
  ] as const)("go with the reading, text or analysis they came from: $type", (action) => {
    expect(reducer(analysed(), action)).not.toHaveProperty("proposals");
  });

  it("are dropped, not the draft, when the stored list is wrong", () => {
    const items = storage();
    const put = (stored: unknown) =>
      items.set(draftKey("u", "s"), JSON.stringify({ ...analysed(), proposals: stored }));
    put("nonsense");
    expect(reload()).not.toHaveProperty("proposals");
    // A word the text does not have.
    put([{ word: 7, kind: "skipped" }, proposals[1]]);
    expect(reload().proposals).toEqual([proposals[1]]);
  });
});

const recording = (): Recording => ({ blob: new Blob(["x"]), url: "blob:x", seconds: 3 });
const answer = {
  ok: true,
  model: "m",
  words: ["Bir", "ikki"].map((text, i) => ({ text, start: i, end: i + 0.5, confidence: 1 })),
};

describe("an analysis that was cleared", () => {
  it("attaches nothing when its answer arrives", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    let done!: (value: unknown) => void;
    vi.mocked(transcribe).mockReturnValue(new Promise((r) => (done = r)) as never);
    const current = recording();
    const onSpeech = vi.fn();
    const search = render(() => useErrorSearch(current, "Bir ikki.", onSpeech));
    const running = search().run();
    search().clear();
    done(answer);
    await running;
    expect(onSpeech).not.toHaveBeenCalled();
    expect(search().result).toBeNull();
  });
});

describe("a microphone allowed after the teacher left", () => {
  function microphone() {
    const stop = vi.fn();
    const track = { stop };
    const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
    let allow!: () => void;
    const started = vi.fn();
    class FakeRecorder {
      static isTypeSupported = () => true;
      state = "inactive";
      start = started;
      stop() {}
    }
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("navigator", {
      mediaDevices: { getUserMedia: () => new Promise((r) => (allow = () => r(stream))) },
    });
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    return { stop, started, allow: () => allow(), recorder: render(useRecorder) };
  }

  it.each(["stop", "discard"] as const)("is closed at once after %s", async (leave) => {
    const mic = microphone();
    const starting = mic.recorder().start();
    mic.recorder()[leave]();
    mic.allow();
    expect(await starting).toBe(false);
    expect(mic.stop).toHaveBeenCalled();
    expect(mic.started).not.toHaveBeenCalled();
    expect(mic.recorder()).toMatchObject({ state: "idle", ready: false });
  });

  it("stays open if it was asked for again meanwhile", async () => {
    const mic = microphone();
    const first = mic.recorder().prepare();
    mic.recorder().stop();
    const second = mic.recorder().prepare();
    mic.allow();
    expect(await second).toBe(true);
    await first;
    expect(mic.stop).not.toHaveBeenCalled();
  });
});

describe("the waiting counter", () => {
  it("is outside the announced status", () => {
    const html = renderToStaticMarkup(
      <AnalysisStatus searching seconds={4} result={null} open={0} end={8} levels={[0.3]} />,
    );
    const status = /<div role="status">(.*?)<\/div>/.exec(html)![1];
    expect(status).toContain("waiting for the answer");
    expect(status).not.toContain("4");
    expect(html).toMatch(/<p aria-hidden="true"[^>]*>4 seconds/);
  });
});

describe("slices of the recording", () => {
  it("are decoded from the Blob, not fetched", async () => {
    const fetched = vi.fn();
    vi.stubGlobal("fetch", fetched);
    vi.stubGlobal(
      "OfflineAudioContext",
      class {
        decodeAudioData = async () => ({});
      },
    );
    const replay = createReplay(
      { timings: [], pauses: [], audioUrl: "blob:x", audio: new Blob(["x"]) },
      () => undefined,
    );
    expect(await replay.decode()).toBe(true);
    expect(fetched).not.toHaveBeenCalled();
  });

  it("that cannot be decoded are reported", async () => {
    vi.stubGlobal(
      "OfflineAudioContext",
      class {
        decodeAudioData = async () => {
          throw new Error("no");
        };
      },
    );
    const audio = new Blob(["x"]);
    const replay = render(() => useReplay({ timings: [], pauses: [], audioUrl: "blob:x", audio }));
    expect(replay().slicesFailed).toBe(false);
    await new Promise((r) => setTimeout(r, 20));
    expect(replay().slicesFailed).toBe(true);
    expect(replay().canSlice).toBe(false);
  });

  it("silence the full player before they start", () => {
    vi.stubGlobal("performance", { now: () => 0 });
    vi.stubGlobal("requestAnimationFrame", () => 1);
    vi.stubGlobal("cancelAnimationFrame", () => undefined);
    const onParts = vi.fn();
    const replay = createReplay(
      { timings: [{ start: 0, end: 1 }], pauses: [], onParts },
      () => undefined,
    );
    replay.playParts([{ from: 0, to: 1 }]);
    expect(onParts).toHaveBeenCalled();
  });
});
