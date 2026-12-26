import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DeviceRead } from "./DeviceRead";
import { AnalysisStatus } from "./Analysis";
import { render } from "./hooks.harness";
import { ReadStep } from "./ReadStep";
import { RecordingStopped } from "./RecordingStopped";
import { TextStep } from "./TextStep";
import { useErrorSearch } from "./useErrorSearch";
import { builtinPassages } from "@/lib/content";
import type { Recorder, Recording } from "@/lib/recorder";
import { transcribe } from "@/lib/speech.functions";

const hooked = vi.hoisted(() => ({ on: false }));
vi.mock("react", async (original) => {
  const real = await original<Record<string, unknown>>();
  const { hooks } = await import("./hooks.harness");
  const swapped = Object.fromEntries(
    Object.entries(hooks).map(([name, fake]) => [
      name,
      (...args: never[]) =>
        ((hooked.on ? fake : real[name]) as (...a: never[]) => unknown)(...args),
    ]),
  );
  return { ...real, ...swapped };
});
vi.mock("@/lib/i18n", () => {
  const t = (_uz: string, en: string) => en;
  return { useT: () => t, useLang: () => ({ lang: "en", setLang: () => undefined }) };
});
vi.mock("@/lib/speech.functions", () => ({ transcribe: vi.fn(), speechAvailable: vi.fn() }));

afterEach(() => {
  hooked.on = false;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const nothing = () => undefined;
const passage = builtinPassages[0];
const STOPPED = "The recording stopped";

const recorder = (over: Partial<Recorder>): Recorder => ({
  state: "idle",
  recording: null,
  level: 0,
  levels: [],
  ready: true,
  cut: false,
  prepare: async () => true,
  start: async () => true,
  pause: nothing,
  resume: nothing,
  stop: nothing,
  discard: nothing,
  ...over,
});

const readStep = (state: Recorder["state"]) =>
  renderToStaticMarkup(
    <ReadStep
      passage={passage}
      marks={[]}
      seconds={20}
      running
      recorder={recorder({ state })}
      record
      onMarks={nothing}
      onStart={nothing}
      onPause={nothing}
      onResume={nothing}
      onFinish={nothing}
      onBack={nothing}
    />,
  );

/** The first element with this as its only text. */
function find(node: ReactNode, label: string): ReactElement<{ onClick: () => void }> | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, label);
      if (hit) return hit;
    }
    return null;
  }
  if (!isValidElement<{ children?: ReactNode; onClick: () => void }>(node)) return null;
  return node.props.children === label ? node : find(node.props.children, label);
}
const has = (node: ReactNode, type: unknown): boolean =>
  Array.isArray(node)
    ? node.some((child) => has(child, type))
    : isValidElement<{ children?: ReactNode }>(node) &&
      (node.type === type || has(node.props.children, type));

describe("a recording that stopped by itself", () => {
  it("is said while reading from paper, but not while it runs", () => {
    expect(readStep("stopped")).toContain(STOPPED);
    expect(readStep("stopped")).toContain("Marks and time are not affected");
    expect(readStep("recording")).not.toContain(STOPPED);
  });

  it("is said on the child’s page", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("document", new EventTarget());
    hooked.on = true;
    const fake = recorder({});
    const page = render(() =>
      DeviceRead({
        passage,
        again: null,
        running: true,
        recorder: fake,
        onStart: nothing,
        onResume: nothing,
        onPause: nothing,
        onDone: nothing,
        onPaper: nothing,
        onBack: nothing,
      }),
    );
    find(page(), "Start recording")!.props.onClick();

    for (let i = 0; i < 4; i++) {
      page();
      await vi.advanceTimersByTimeAsync(1000);
    }
    expect(has(page(), RecordingStopped)).toBe(false);
    fake.cut = true;
    expect(has(page(true), RecordingStopped)).toBe(true);
  });
});

describe("the text step", () => {
  it("does not promise that the recording never leaves", () => {
    const html = renderToStaticMarkup(
      <TextStep
        space="app"
        name="Ali"
        grade={2}
        own={[]}
        assessments={[]}
        chosen={null}
        setup="paper"
        onSetup={nothing}
        record
        onRecord={nothing}
        onNext={nothing}
      />,
    );
    expect(html).toContain("unless you ask to analyse it");
  });
});

describe("the error search", () => {
  const recording: Recording = { blob: new Blob(["x".repeat(2000)]), url: "blob:x", seconds: 30 };
  const words = passage.body.match(/[\p{L}‘’-]+/gu)!.map((text) => ({ text }));

  it("keeps an answer that arrives after the step is left, for one try", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    let answer!: (value: unknown) => void;
    vi.mocked(transcribe).mockReturnValue(new Promise((done) => (answer = done)) as never);
    hooked.on = true;
    let current: Recording | null = recording;
    const onSpeech = vi.fn();
    const search = render(() => useErrorSearch(current, passage.body, onSpeech));
    const done = search().run();
    expect(search().searching).toBe(true);
    // The check step is gone by now; the session, which holds the hook, is not.
    answer({ ok: true, words: words.filter((_, i) => i !== 1), remaining: 3 });
    await done;
    expect(onSpeech.mock.calls[0][1]).toEqual([{ word: 1, kind: "skipped" }]);
    expect(search().searching).toBe(false);
    expect(transcribe).toHaveBeenCalledTimes(1);
    current = null;
    // A new recording starts clean.
    expect(search(true).result).toBeNull();
  });
});

describe("every state of an analysis", () => {
  const status = (over: Partial<Parameters<typeof AnalysisStatus>[0]>) =>
    renderToStaticMarkup(
      <AnalysisStatus
        searching={false}
        seconds={0}
        result={null}
        open={0}
        end={8}
        levels={[0.3, 0, 0.3, 0.3, 0, 0.2]}
        {...over}
      />,
    );
  const arrived = { found: 0, lastWord: 8, timed: 9, stops: 1 };

  it("is silent before anything is sent", () => {
    expect(status({})).toBe('<div class="sr-only"><div role="status"></div></div>');
  });

  it("shows the recorded strokes and the seconds waited, and no percentage", () => {
    const html = status({ searching: true, seconds: 4 });
    expect(html).toContain("waiting for the answer");
    expect(html).toContain("4 seconds");
    expect(html.match(/<svg/g)).toHaveLength(2);
    expect(html).not.toContain("%");
  });

  it("states what arrived", () => {
    const html = status({ result: { ...arrived, found: 2 }, open: 2 });
    expect(html).toContain("The time of 9 of 9 words was found. 1 stop.");
    expect(html).toContain("2 words for you to look at.");
  });

  it("never calls a reading correct", () => {
    expect(status({ result: arrived })).toContain("does not mean there were no errors");
    const short = status({ result: { ...arrived, lastWord: 3 } });
    expect(short).toContain("could not be compared");
    expect(short).not.toContain("no mismatches");
  });

  it("makes no result of silence, failure or a timeout", () => {
    expect(status({ result: { code: "nothing-heard" } })).toContain("No result was made");
    for (const code of ["failed", "timeout"] as const) {
      expect(status({ result: { code } })).toContain("there is no result from it");
    }
    expect(status({ result: { code: "daily-limit" } })).toContain("used up");
  });
});
