import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CountLabel } from "./BookCover";
import { useCountdown } from "./countdown";
import { DeviceRead } from "./DeviceRead";
import { render } from "./hooks.harness";
import { ReadStep } from "./ReadStep";
import { builtinPassages } from "@/lib/content";
import type { Recorder } from "@/lib/recorder";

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

let page: EventTarget & { hidden?: boolean };
beforeEach(() => {
  vi.useFakeTimers();
  page = new EventTarget();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("document", page);
  hooked.on = true;
});
afterEach(() => {
  hooked.on = false;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const passage = builtinPassages[0];
const firstWords = passage.body.slice(0, 20);
const nothing = () => undefined;

type Props = { children?: ReactNode; onClick?: () => void };
function find(node: ReactNode, label: string): ReactElement<Props> | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, label);
      if (hit) return hit;
    }
    return null;
  }
  if (!isValidElement<Props>(node)) return null;
  return node.props.children === label ? node : find(node.props.children, label);
}
/** Everything passed down: the text of the passage may not be anywhere in it. */
const shown = (node: ReactNode) => JSON.stringify(node, (key, v) => (key === "_owner" ? 0 : v));

function mic(log: string[], over: Partial<Recorder> = {}): Recorder {
  return {
    state: "idle",
    recording: null,
    level: 0,
    levels: [],
    ready: true,
    cut: false,
    prepare: async () => (log.push("microphone open"), true),
    start: async () => (log.push("recording"), true),
    pause: nothing,
    resume: nothing,
    stop: () => log.push("microphone closed"),
    discard: nothing,
    ...over,
  };
}

/** Without a DOM nothing renders by itself, so it is done all along the way. */
async function tick(read: () => unknown, ms: number) {
  for (let done = 0; done < ms; done += 10) {
    read();
    await vi.advanceTimersByTimeAsync(10);
  }
  read();
}

function device(log: string[], recorder = mic(log)) {
  const read = render(() =>
    DeviceRead({
      passage,
      again: null,
      running: true,
      recorder,
      onStart: () => log.push("clock"),
      onResume: nothing,
      onPause: nothing,
      onDone: nothing,
      onPaper: nothing,
      onBack: nothing,
    }),
  );
  read();
  log.length = 0;
  return read;
}

function paper(log: string[], recorder = mic(log), record = true) {
  let seconds = 0;
  return render(() =>
    ReadStep({
      passage,
      marks: [],
      seconds,
      running: seconds > 0,
      recorder,
      record,
      onMarks: nothing,
      onStart: () => {
        log.push("clock");
        seconds = 0.1;
      },
      onPause: nothing,
      onResume: nothing,
      onFinish: nothing,
      onBack: nothing,
    }),
  );
}

describe("the countdown", () => {
  it("goes 3, 2, 1 and calls once at zero", async () => {
    const zero = vi.fn();
    const read = render(() => useCountdown(zero));
    read().begin();
    const seen = [read().count];
    for (let i = 0; i < 4; i++) {
      await tick(read, 1000);
      seen.push(read().count);
    }
    expect(seen).toEqual([3, 2, 1, 0, 0]);
    expect(zero).toHaveBeenCalledTimes(1);
  });

  it("is called off when the page is hidden", async () => {
    const zero = vi.fn();
    const read = render(() => useCountdown(zero));
    read().begin();
    await tick(read, 1500);
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    await tick(read, 5000);
    expect(read().count).toBeNull();
    expect(zero).not.toHaveBeenCalled();
  });

  it("writes only the numbers reached", () => {
    hooked.on = false;
    const written = (count: number | null) =>
      [
        ...renderToStaticMarkup(<CountLabel title="A" count={count} />).matchAll(
          /data-written="(\d)"/g,
        ),
      ].map((m) => m[1]);
    expect(written(null)).toEqual([]);
    expect(written(3)).toEqual(["3"]);
    expect(written(2)).toEqual(["3", "2"]);
    expect(written(0)).toEqual(["3", "2", "1"]);
  });
});

describe("reading from the screen", () => {
  it("opens the microphone, counts, records, starts the clock, then shows the text", async () => {
    const log: string[] = [];
    const read = device(log);
    expect(shown(read())).not.toContain(firstWords);
    find(read(), "Start recording")!.props.onClick!();
    await tick(read, 2990);
    expect(log).toEqual(["microphone open"]);
    expect(shown(read())).not.toContain(firstWords);
    await tick(read, 20);
    expect(log).toEqual(["microphone open", "recording", "clock"]);
    expect(shown(read())).toContain(firstWords);
  });

  it("does not count without a microphone", async () => {
    const log: string[] = [];
    let allowed = true;
    const read = device(log, mic(log, { prepare: async () => allowed }));
    allowed = false;
    find(read(), "Start recording")!.props.onClick!();
    await tick(read, 5000);
    expect(log).toEqual([]);
    expect(find(read(), "Start recording")).not.toBeNull();
  });
});

describe("reading from paper", () => {
  it("hides the text and starts nothing until the count ends", async () => {
    const log: string[] = [];
    const read = paper(log);
    expect(shown(read())).not.toContain(firstWords);
    find(read(), "Start")!.props.onClick!();
    await tick(read, 2990);
    expect(log).toEqual(["microphone open"]);
    expect(shown(read())).not.toContain(firstWords);
    await tick(read, 20);
    expect(log).toEqual(["microphone open", "recording", "clock"]);
    expect(shown(read(true))).toContain(firstWords);
  });

  it("closes the microphone when it is cancelled", async () => {
    const log: string[] = [];
    const read = paper(log);
    find(read(), "Start")!.props.onClick!();
    await tick(read, 1500);
    find(read(), "Cancel")!.props.onClick!();
    await tick(read, 5000);
    expect(log).toEqual(["microphone open", "microphone closed"]);
  });

  it("goes on without a refused microphone and does not ask again", async () => {
    const log: string[] = [];
    const read = paper(log, mic(log, { state: "denied", prepare: async () => false }));
    find(read(), "Start")!.props.onClick!();
    await tick(read, 1000);
    await tick(read, 2100);
    await tick(read, 1000);
    expect(log).toEqual(["clock"]);
  });
});
