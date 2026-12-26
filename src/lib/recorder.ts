/** The microphone. What it records stays in this page's memory and is gone with it. */
import { useCallback, useEffect, useRef, useState } from "react";

export const MAX_RECORDING_SECONDS = 5 * 60;

/** One entry of `levels` covers this long: a stroke of the live row. */
export const LEVEL_SECONDS = 0.2;
const MAX_LEVELS = MAX_RECORDING_SECONDS / LEVEL_SECONDS;
const SAMPLE_MS = (LEVEL_SECONDS * 1000) / 2;

/** A shorter silence from the system is a blip, not a phone call. */
const MUTE_GRACE_MS = 1000;

export type RecorderState =
  "idle" | "asking" | "recording" | "stopped" | "denied" | "unsupported" | "failed";

export interface Recording {
  blob: Blob;
  url: string;
  seconds: number;
}

/** Safari records mp4, others webm; undefined leaves the choice to the browser. */
export function pickMimeType(isSupported: (type: string) => boolean): string | undefined {
  return ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find(isSupported);
}

export function errorState(error: unknown): "denied" | "failed" {
  const name = (error as { name?: string } | null)?.name;
  return name === "NotAllowedError" || name === "SecurityError" ? "denied" : "failed";
}

interface Meter {
  stop: () => void;
}

function meter(stream: MediaStream, onLevel: (level: number) => void): Meter {
  if (typeof AudioContext === "undefined") return { stop: () => undefined };
  const context = new AudioContext();
  void context.resume().catch(() => undefined);
  const analyser = context.createAnalyser();
  analyser.fftSize = 512;
  context.createMediaStreamSource(stream).connect(analyser);
  const data = new Uint8Array(analyser.fftSize);
  const timer = window.setInterval(() => {
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const value of data) sum += ((value - 128) / 128) ** 2;
    onLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
  }, SAMPLE_MS);
  return {
    stop: () => {
      window.clearInterval(timer);
      void context.close().catch(() => undefined);
    },
  };
}

export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [recording, setRecording] = useState<Recording | null>(null);
  const [level, setLevel] = useState(0);
  /** The loudness of the last recording, one per stroke. In memory only. */
  const [history, setHistory] = useState<number[]>([]);
  /** The first of the two samples that make one stroke. */
  const half = useRef<number | null>(null);
  /** The microphone is open. */
  const [ready, setReady] = useState(false);
  /** The recording ended without being asked to: the limit, a call, the microphone. */
  const [cut, setCut] = useState(false);
  const asked = useRef(false);

  const stream = useRef<MediaStream | null>(null);
  const opening = useRef<Promise<MediaStream | null> | null>(null);
  /** Counts stops, discards and unmounts: a permission answered after one is not used. */
  const left = useRef(0);
  /** The count when the microphone was last asked for. */
  const wanted = useRef(0);
  const levels = useRef<Meter | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const url = useRef<string | null>(null);
  const alive = useRef(true);
  /** Recorded time, pauses excluded. */
  const clock = useRef({ done: 0, since: null as number | null });
  const limit = useRef<number | undefined>(undefined);

  const seconds = () => {
    const { done, since } = clock.current;
    return (done + (since === null ? 0 : Date.now() - since)) / 1000;
  };

  const hear = useCallback((value: number) => {
    setLevel(value);
    // A paused recording hears nothing, so it writes nothing.
    if (recorder.current?.state === "paused") return;
    if (half.current === null) {
      half.current = value;
      return;
    }
    const loudest = Math.max(half.current, value);
    half.current = null;
    setHistory((all) => [...all.slice(1 - MAX_LEVELS), loudest]);
  }, []);

  const release = useCallback(() => {
    window.clearTimeout(limit.current);
    levels.current?.stop();
    levels.current = null;
    stream.current?.getTracks().forEach((track) => {
      track.onended = null;
      track.onmute = null;
      track.stop();
    });
    stream.current = null;
    setReady(false);
    setLevel(0);
  }, []);

  const end = useCallback(() => {
    window.clearTimeout(limit.current);
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
    else release();
  }, [release]);

  const stop = useCallback(() => {
    left.current++;
    asked.current = true;
    end();
  }, [end]);

  const armLimit = () => {
    window.clearTimeout(limit.current);
    limit.current = window.setTimeout(end, (MAX_RECORDING_SECONDS - seconds()) * 1000);
  };

  const open = useCallback(() => {
    wanted.current = left.current;
    if (stream.current) return Promise.resolve(stream.current);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("unsupported");
      return Promise.resolve(null);
    }
    setState("asking");
    opening.current ??= navigator.mediaDevices
      .getUserMedia({
        // Cleaning up the sound cuts quiet children.
        audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false },
      })
      .then((next) => {
        if (!alive.current || wanted.current !== left.current) {
          next.getTracks().forEach((track) => track.stop());
          setState("idle");
          return null;
        }
        stream.current = next;
        // A phone call takes the microphone away: keep what was recorded.
        // An iPhone may only mute it, and would go on recording silence.
        next.getAudioTracks().forEach((track) => {
          track.onended = end;
          track.onmute = () => {
            window.setTimeout(() => {
              if (track.muted && recorder.current?.state === "recording") end();
            }, MUTE_GRACE_MS);
          };
        });
        levels.current = meter(next, hear);
        setReady(true);
        setState("idle");
        return next;
      })
      .catch((error: unknown) => {
        setState(errorState(error));
        return null;
      })
      .finally(() => {
        opening.current = null;
      });
    return opening.current;
  }, [end, hear]);

  const discard = useCallback(() => {
    left.current++;
    if (recorder.current) {
      recorder.current.onstop = null;
      recorder.current.ondataavailable = null;
      if (recorder.current.state !== "inactive") recorder.current.stop();
      recorder.current = null;
    }
    release();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = null;
    setRecording(null);
    setHistory([]);
    setCut(false);
    setState("idle");
  }, [release]);

  /** Opens the microphone without recording, to show that it hears. */
  const prepare = useCallback(async () => (await open()) !== null, [open]);

  async function start(): Promise<boolean> {
    if (recorder.current && recorder.current.state !== "inactive") return true;
    const before = left.current;
    const input = await open();
    // Left while the browser was asking, even if the microphone has been asked for again since.
    if (!input || before !== left.current) return false;
    try {
      const mimeType = pickMimeType((type) => MediaRecorder.isTypeSupported(type));
      const next = new MediaRecorder(input, { mimeType, audioBitsPerSecond: 32000 });
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      next.onstop = () => {
        const length = seconds();
        clock.current = { done: 0, since: null };
        release();
        setCut(!asked.current);
        const blob = new Blob(chunks, { type: next.mimeType });
        if (!blob.size) return setState("failed");
        if (url.current) URL.revokeObjectURL(url.current);
        url.current = URL.createObjectURL(blob);
        setRecording({ blob, url: url.current, seconds: length });
        setState("stopped");
      };
      recorder.current = next;
      asked.current = false;
      half.current = null;
      setHistory([]);
      setCut(false);
      // No timeslice: fragments from Safari and Chrome seek badly.
      next.start();
      clock.current = { done: 0, since: Date.now() };
      armLimit();
      setState("recording");
      return true;
    } catch {
      release();
      setState("failed");
      return false;
    }
  }

  function pause() {
    if (recorder.current?.state !== "recording") return;
    recorder.current.pause();
    window.clearTimeout(limit.current);
    clock.current = { done: seconds() * 1000, since: null };
  }

  function resume() {
    if (recorder.current?.state !== "paused") return;
    recorder.current.resume();
    clock.current.since = Date.now();
    armLimit();
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      // eslint-disable-next-line react-hooks/exhaustive-deps
      left.current++;
      if (recorder.current) {
        recorder.current.onstop = null;
        if (recorder.current.state !== "inactive") recorder.current.stop();
      }
      release();
      if (url.current) URL.revokeObjectURL(url.current);
    };
  }, [release]);

  return {
    state,
    recording,
    level,
    levels: history,
    ready,
    cut,
    prepare,
    start,
    pause,
    resume,
    stop,
    discard,
  };
}

export type Recorder = ReturnType<typeof useRecorder>;
