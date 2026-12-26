/**
 * One clock for the replay. With sound its time is the recording's, without it
 * `performance.now()`. Time reaches subscribers every frame without rendering React; only
 * starting, stopping and the speed are state.
 */
import { useEffect, useMemo, useState } from "react";

import type { Pause, WordTiming } from "@/lib/types";

export interface ReplayState {
  /** Seconds, on the recording's timeline. */
  time: number;
  playing: boolean;
  /** Playing, or stopped part of the way. When false the page is at rest. */
  active: boolean;
}

export interface TimeRange {
  from: number;
  to: number;
}

export interface ReplayInput {
  timings: (WordTiming | null)[];
  pauses: Pause[];
  audioUrl?: string;
  /** The same recording as data: decoded from here, as the page may not fetch `blob:`. */
  audio?: Blob;
  /** Called before parts are played: anything else making sound should stop. */
  onParts?: () => void;
  /** No recording: the words pass at one average pace. */
  even?: { seconds: number; words: number };
}

export const evenTimings = (seconds: number, words: number): WordTiming[] =>
  Array.from({ length: words }, (_, i) => ({
    start: (i * seconds) / words,
    end: ((i + 1) * seconds) / words,
  }));

/** Key places: the waits and the doubtful words, each from a little before to a little after. */
export function keyPlaces(
  timings: (WordTiming | null)[],
  pauses: Pause[],
  words: number[],
): TimeRange[] {
  const places: TimeRange[] = [];
  for (const { beforeWord, seconds } of pauses) {
    const after = timings[beforeWord];
    if (after) places.push({ from: after.start - seconds, to: after.start });
  }
  for (const word of words) {
    const time = timings[word];
    if (time) places.push({ from: time.start, to: time.end });
  }
  const ranges: TimeRange[] = [];
  for (const place of places.sort((a, b) => a.from - b.from)) {
    const from = Math.max(0, place.from - 0.6);
    const to = place.to + 0.4;
    const last = ranges.at(-1);
    if (last && from <= last.to) last.to = Math.max(last.to, to);
    else ranges.push({ from, to });
  }
  return ranges;
}

export interface ReplayStatus {
  playing: boolean;
  rate: number;
  /** Only some parts are being played (key places, one word). */
  parts: boolean;
}

export function createReplay(input: ReplayInput, onStatus: (status: ReplayStatus) => void) {
  const url = input.even ? undefined : input.audioUrl;
  const track = input.even ? evenTimings(input.even.seconds, input.even.words) : input.timings;
  const timed = track.filter((t): t is WordTiming => t !== null);
  // Without sound there is nothing to hear before the first word.
  const from = url || !timed.length ? 0 : Math.max(0, Math.min(...timed.map((t) => t.start)) - 0.3);
  const to = timed.length ? Math.max(...timed.map((t) => t.end)) + (input.even ? 0 : 0.2) : 0;

  const listeners = new Set<(state: ReplayState) => void>();
  let time = from;
  let playing = false;
  let active = false;
  let rate = 1;
  let frame = 0;
  /** The silent clock: the time it read at `since`. */
  let base = from;
  let since = 0;
  let parts: TimeRange[] | null = null;
  let part = 0;
  let audio: HTMLAudioElement | null = null;
  let context: AudioContext | null = null;
  let source: AudioBufferSourceNode | null = null;
  let sourceSince = 0;
  let buffer: AudioBuffer | null = null;

  const state = (): ReplayState => ({ time, playing, active });
  const emit = () => listeners.forEach((listener) => listener(state()));
  const status = () => onStatus({ playing, rate, parts: parts !== null });

  const silence = () => {
    cancelAnimationFrame(frame);
    audio?.pause();
    if (source) {
      source.onended = null;
      source.stop();
      source = null;
    }
  };

  function finish() {
    silence();
    playing = false;
    active = false;
    parts = null;
    time = from;
    emit();
    status();
  }

  function startPart() {
    const range = parts![part];
    time = base = range.from;
    since = performance.now();
    if (!url || !buffer) return;
    context ??= new AudioContext();
    void context.resume().catch(() => undefined);
    source?.stop();
    source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    sourceSince = context.currentTime;
    source.start(0, range.from, range.to - range.from);
  }

  function tick() {
    if (parts) {
      time =
        source && context
          ? parts[part].from + (context.currentTime - sourceSince)
          : base + ((performance.now() - since) / 1000) * rate;
      if (time >= parts[part].to) {
        if (++part >= parts.length) return finish();
        startPart();
      }
    } else if (audio) {
      time = audio.currentTime;
    } else {
      time = base + ((performance.now() - since) / 1000) * rate;
      if (time >= to) return finish();
    }
    emit();
    frame = requestAnimationFrame(tick);
  }

  function run() {
    cancelAnimationFrame(frame);
    base = time;
    since = performance.now();
    if (url) {
      if (!audio) {
        audio = new Audio(url);
        audio.onended = finish;
      }
      audio.playbackRate = rate;
      if (Math.abs(audio.currentTime - time) > 0.05) audio.currentTime = time;
      audio.play().catch(() => pause());
    }
    frame = requestAnimationFrame(tick);
  }

  function play() {
    if (!timed.length) return;
    if (parts) silence();
    parts = null;
    if (!active || time >= to - 0.01) time = from;
    playing = active = true;
    run();
    emit();
    status();
  }

  function pause() {
    silence();
    playing = false;
    emit();
    status();
  }

  function seek(t: number) {
    if (parts) silence();
    parts = null;
    time = Math.min(Math.max(t, from), to);
    active = true;
    if (playing) run();
    else if (audio) audio.currentTime = time;
    emit();
    status();
  }

  return {
    from,
    to,
    sound: url !== undefined,
    play,
    pause,
    seek,
    setRate(next: number) {
      base = time;
      since = performance.now();
      rate = next;
      if (audio) audio.playbackRate = next;
      status();
    },
    playParts(ranges: TimeRange[]) {
      // With sound the slices are cut from the decoded recording, so it has to be decoded.
      if (!ranges.length || (url && !buffer)) return;
      input.onParts?.();
      silence();
      parts = ranges;
      part = 0;
      playing = active = true;
      startPart();
      frame = requestAnimationFrame(tick);
      emit();
      status();
    },
    /** Decodes the recording once, for slices. Resolves false when the browser cannot. */
    async decode(): Promise<boolean> {
      if (!url || typeof OfflineAudioContext === "undefined") return false;
      try {
        const bytes = await (input.audio ?? (await (await fetch(url)).blob())).arrayBuffer();
        buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes);
        return true;
      } catch {
        return false;
      }
    },
    subscribe(listener: (state: ReplayState) => void) {
      listeners.add(listener);
      listener(state());
      return () => void listeners.delete(listener);
    },
    destroy() {
      silence();
      playing = active = false;
      parts = null;
      time = from;
      if (audio) {
        audio.onended = null;
        audio = null;
      }
      void context?.close().catch(() => undefined);
      context = null;
    },
  };
}

export type Replay = Omit<ReturnType<typeof createReplay>, "decode" | "destroy"> &
  ReplayStatus & { canSlice: boolean; slicesFailed: boolean };

export function useReplay(input: ReplayInput): Replay {
  const [status, setStatus] = useState<ReplayStatus>({ playing: false, rate: 1, parts: false });
  const [canSlice, setCanSlice] = useState(false);
  const [slicesFailed, setSlicesFailed] = useState(false);
  // By value: a caller may build a new array on every render, which must not stop the replay.
  const key = [
    input.audioUrl,
    input.even?.seconds,
    input.even?.words,
    input.timings.map((t) => (t ? `${t.start}-${t.end}` : "")).join(),
  ].join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const engine = useMemo(() => createReplay(input, setStatus), [key]);

  useEffect(() => {
    let current = true;
    void engine.decode().then((ok) => {
      if (!current) return;
      setCanSlice(ok);
      setSlicesFailed(!ok && engine.sound);
    });
    return () => {
      current = false;
      engine.destroy();
      setStatus({ playing: false, rate: 1, parts: false });
      setCanSlice(false);
      setSlicesFailed(false);
    };
  }, [engine]);

  return useMemo(
    () => ({ ...engine, ...status, canSlice, slicesFailed }),
    [engine, status, canSlice, slicesFailed],
  );
}
