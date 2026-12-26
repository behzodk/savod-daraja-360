import { useCallback, useEffect, useRef, useState } from "react";

import { recognize } from "@/lib/local-speech";
import type { Recording } from "@/lib/recorder";
import { tokenize } from "@/lib/score";
import { AUDIO, type SpeechErrorCode } from "@/lib/speech";
import { transcribe } from "@/lib/speech.functions";
import { alignReading, speechOf } from "@/lib/timing";
import type { ProposedMark, Speech } from "@/lib/types";

export type SearchCode = SpeechErrorCode | "offline";

export type SearchResult =
  | {
      found: number;
      lastWord: number;
      /** Words whose time was found. */
      timed: number;
      stops: number;
    }
  | { code: SearchCode };

/** The server gives up after 25 seconds; a connection that never answers is given up here. */
const GIVE_UP_MS = 40_000;

function withTimeout<T>(work: Promise<T>): Promise<T | "timeout"> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<"timeout">((done) => {
    timer = setTimeout(() => done("timeout"), GIVE_UP_MS);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

async function search(
  recording: Recording,
  body: string,
  local: boolean,
): Promise<{ result: SearchResult; proposals: ProposedMark[]; speech?: Speech }> {
  const fail = (code: SearchCode) => ({ result: { code }, proposals: [] });
  // Refused here too, so a recording that cannot pass is never sent.
  if (!local && recording.blob.size > AUDIO.maxBytes) return fail("too-large");
  if (!local && recording.seconds > AUDIO.maxSeconds) return fail("too-long");
  if (!local && !navigator.onLine) return fail("offline");
  const form = new FormData();
  form.append("audio", recording.blob);
  form.append("seconds", String(Math.max(AUDIO.minSeconds, Math.round(recording.seconds))));
  try {
    const answer = local
      ? await recognize(recording.blob)
      : await withTimeout(transcribe({ data: form }));
    if (answer === "timeout") return fail("timeout");
    if (!answer.ok) return fail(answer.code);
    const reading = alignReading(tokenize(body), answer.words);
    const { marks, lastWord } = reading;
    if (lastWord === null) return fail("nothing-heard");
    return {
      result: {
        found: marks.length,
        lastWord,
        timed: reading.timings.filter(Boolean).length,
        stops: reading.pauses.length,
      },
      proposals: marks,
      speech: speechOf(answer.model, reading),
    };
  } catch {
    return fail(navigator.onLine ? "failed" : "offline");
  }
}

interface Held {
  /** The recording it belongs to: a new one starts clean. */
  of: Recording;
  local: boolean;
  /** When it was sent. */
  since: number;
  result: SearchResult | null;
}

/**
 * The search of one recording. The session holds it, because every try is counted against the
 * daily limit: moving to another step must not throw the answer away.
 */
export function useErrorSearch(
  recording: Recording | null,
  body: string,
  /** Receives what a successful search found, to be kept with the session. */
  onSpeech?: (speech: Speech | undefined, proposals: ProposedMark[], lastWord: number) => void,
  automatic = false,
) {
  const [held, setHeld] = useState<Held | null>(null);
  const latest = useRef(recording);
  latest.current = recording;
  const mine = held && held.of === recording ? held : null;

  /** Which run is wanted: an answer to an older or cleared one is dropped. */
  const token = useRef(0);

  const run = useCallback(
    async (local = false) => {
      if (!recording) return;
      const ticket = ++token.current;
      const since = Date.now();
      setHeld({ of: recording, local, since, result: null });
      const { result, speech, proposals } = await search(recording, body, local);
      if (ticket !== token.current || latest.current !== recording) return;
      setHeld({ of: recording, local, since, result });
      if (!("code" in result)) onSpeech?.(speech, proposals, result.lastWord);
    },
    [recording, body, onSpeech],
  );

  const started = useRef<Recording | null>(null);
  useEffect(() => {
    if (!automatic || !recording || started.current === recording) return;
    started.current = recording;
    void run(true);
  }, [automatic, recording, run]);

  const clear = useCallback(() => {
    token.current++;
    setHeld(null);
  }, []);

  return {
    local: mine?.local ?? false,
    searching: mine !== null && mine.result === null,
    since: mine?.since ?? null,
    result: mine?.result ?? null,
    run,
    clear,
  };
}

export type ErrorSearchState = ReturnType<typeof useErrorSearch>;
