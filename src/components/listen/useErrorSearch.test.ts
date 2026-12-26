import { afterEach, describe, expect, it, vi } from "vitest";

import { hooks, render } from "./hooks.harness";
import { useErrorSearch } from "./useErrorSearch";
import type { Recording } from "@/lib/recorder";
import { recognize } from "@/lib/local-speech";
import { transcribe } from "@/lib/speech.functions";

vi.mock("react", async (real) => ({
  ...(await real<object>()),
  ...(await import("./hooks.harness")).hooks,
}));
vi.mock("@/lib/local-speech", () => ({ recognize: vi.fn() }));
vi.mock("@/lib/speech.functions", () => ({ transcribe: vi.fn(), speechAvailable: vi.fn() }));
void hooks;
afterEach(() => vi.unstubAllGlobals());

const recording = (): Recording => ({ blob: new Blob(["x"]), url: "blob:x", seconds: 3 });
const answer = {
  ok: true,
  model: "scribe_v2",
  remaining: 1,
  words: ["Bir", "ikki"].map((text, i) => ({ text, start: i, end: i + 0.5, confidence: 1 })),
} as const;

describe("useErrorSearch timings", () => {
  it("hands over the timings of the recording it searched", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    vi.mocked(transcribe).mockResolvedValue(answer as never);
    const current = recording();
    const onSpeech = vi.fn();
    const search = render(() => useErrorSearch(current, "Bir ikki.", onSpeech));
    await search().run();
    expect(onSpeech).toHaveBeenCalledWith(
      {
        model: "scribe_v2",
        timings: [
          { start: 0, end: 0.5 },
          { start: 1, end: 1.5 },
        ],
        repeats: [],
        pauses: [],
      },
      [],
      1,
    );
  });

  it("drops the answer for a recording that has been replaced", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    let done!: (value: unknown) => void;
    vi.mocked(transcribe).mockReturnValue(new Promise((r) => (done = r)) as never);
    let current = recording();
    const onSpeech = vi.fn();
    const search = render(() => useErrorSearch(current, "Bir ikki.", onSpeech));
    const running = search().run();
    current = recording();
    search(true);
    done(answer);
    await running;
    expect(onSpeech).not.toHaveBeenCalled();
  });
});

describe("an analysis that gives no result", () => {
  async function outcome(response: unknown) {
    vi.stubGlobal("navigator", { onLine: true });
    vi.mocked(transcribe).mockImplementation(() => response as never);
    const current = recording();
    const onSpeech = vi.fn();
    const search = render(() => useErrorSearch(current, "Bir ikki.", onSpeech));
    const running = search().run();
    await vi.advanceTimersByTimeAsync(60_000);
    await running;
    expect(onSpeech).not.toHaveBeenCalled();
    return search().result;
  }

  it("says nothing was heard, failed or timed out, and proposes nothing", async () => {
    vi.useFakeTimers();
    const heard = (words: unknown[]) => Promise.resolve({ ok: true, model: "m", words });
    expect(await outcome(Promise.resolve({ ok: false, code: "nothing-heard" }))).toEqual({
      code: "nothing-heard",
    });
    // Talk that is not the text is nothing heard too.
    expect(await outcome(heard([{ text: "salom", start: 0, end: 1, confidence: 1 }]))).toEqual({
      code: "nothing-heard",
    });
    expect(await outcome(Promise.resolve({ ok: false, code: "timeout" }))).toEqual({
      code: "timeout",
    });
    expect(await outcome(new Promise(() => undefined))).toEqual({ code: "timeout" });
    const thrown = Promise.reject(new Error("network"));
    thrown.catch(() => undefined);
    expect(await outcome(thrown)).toEqual({ code: "failed" });
    vi.useRealTimers();
  });
});

it("automatically checks each recording once on the device, including in demo", async () => {
  vi.mocked(transcribe).mockClear();
  vi.mocked(recognize).mockResolvedValue({ ...answer, words: [...answer.words] });
  const clip = recording();
  const received = vi.fn();
  const search = render(() => useErrorSearch(clip, "Bir ikki uch.", received, true));
  expect(search().searching).toBe(true);
  await vi.waitFor(() => expect(received).toHaveBeenCalledOnce());
  expect(search(true).result).toMatchObject({ lastWord: 1, found: 0 });
  expect(recognize).toHaveBeenCalledOnce();
  expect(transcribe).not.toHaveBeenCalled();
});
