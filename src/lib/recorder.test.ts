import { afterEach, describe, expect, it, vi } from "vitest";

import { errorState, MAX_RECORDING_SECONDS, pickMimeType, useRecorder } from "./recorder";
import { render } from "@/components/listen/hooks.harness";

vi.mock("react", async (original) => ({
  ...(await original<object>()),
  ...(await import("@/components/listen/hooks.harness")).hooks,
}));

describe("recorder", () => {
  it("takes the first type the browser can record", () => {
    expect(pickMimeType(() => true)).toBe("audio/webm;codecs=opus");
    expect(pickMimeType((type) => type === "audio/mp4")).toBe("audio/mp4");
    expect(pickMimeType(() => false)).toBeUndefined();
  });

  it("tells a refusal from a failure", () => {
    expect(errorState(new DOMException("no", "NotAllowedError"))).toBe("denied");
    expect(errorState(new DOMException("none", "NotFoundError"))).toBe("failed");
  });
});

describe("a recording that ends", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  async function started() {
    const track = {
      onended: null as null | (() => void),
      onmute: null as null | (() => void),
      muted: false,
      stop: () => undefined,
    };
    const stream = { getTracks: () => [track], getAudioTracks: () => [track] };
    class FakeRecorder {
      static isTypeSupported = () => true;
      state = "inactive";
      mimeType = "audio/webm";
      ondataavailable: ((e: unknown) => void) | null = null;
      onstop: (() => void) | null = null;
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.ondataavailable?.({ data: new Blob(["abc"]) });
        this.onstop?.();
      }
    }
    vi.useFakeTimers();
    vi.stubGlobal("window", globalThis);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: async () => stream } });
    vi.stubGlobal("MediaRecorder", FakeRecorder);
    const recorder = render(useRecorder);
    await recorder().start();
    expect(recorder()).toMatchObject({ state: "recording", cut: false });
    return { recorder, track };
  }

  it("keeps one microphone level per 0.2 s, and none while paused", async () => {
    let loud = 128;
    class FakeContext {
      resume = async () => undefined;
      close = async () => undefined;
      createAnalyser = () => ({
        fftSize: 0,
        getByteTimeDomainData: (data: Uint8Array) => data.fill(loud),
      });
      createMediaStreamSource = () => ({ connect: () => undefined });
    }
    vi.stubGlobal("AudioContext", FakeContext);
    const { recorder } = await started();
    vi.advanceTimersByTime(400);
    loud = 144;
    vi.advanceTimersByTime(200);
    expect(recorder().levels).toEqual([0, 0, 0.5]);
    recorder().stop();
    // Kept after the stop, for the strokes shown while the recording is analysed.
    expect(recorder().levels).toHaveLength(3);
    recorder().discard();
    expect(recorder().levels).toEqual([]);
  });

  it("is not flagged when the teacher stops it", async () => {
    const { recorder } = await started();
    recorder().stop();
    expect(recorder()).toMatchObject({ state: "stopped", cut: false });
  });

  it("is flagged at the time limit", async () => {
    const { recorder } = await started();
    vi.advanceTimersByTime(MAX_RECORDING_SECONDS * 1000);
    expect(recorder()).toMatchObject({ state: "stopped", cut: true });
  });

  it("is flagged when a call takes the microphone", async () => {
    const { recorder, track } = await started();
    track.onended!();
    expect(recorder()).toMatchObject({ state: "stopped", cut: true });
  });

  it("is flagged when the phone only mutes the microphone, but not for a blip", async () => {
    const { recorder, track } = await started();
    track.muted = true;
    track.onmute!();
    track.muted = false;
    vi.advanceTimersByTime(2000);
    expect(recorder()).toMatchObject({ state: "recording", cut: false });
    track.muted = true;
    track.onmute!();
    vi.advanceTimersByTime(2000);
    expect(recorder()).toMatchObject({ state: "stopped", cut: true });
  });
});
