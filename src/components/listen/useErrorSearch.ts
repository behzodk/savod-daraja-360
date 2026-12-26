import { useCallback, useRef, useState } from "react";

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
): Promise<{ result: SearchResult; proposals: ProposedMark[]; speech?: Speech }> {
  const fail = (code: SearchCode) => ({ result: { code }, proposals: [] });
  // Refused here too, so a recording that cannot pass is never sent.
  if (recording.blob.size > AUDIO.maxBytes) return fail("too-large");
  if (recording.seconds > AUDIO.maxSeconds) return fail("too-long");
  if (!navigator.onLine) return fail("offline");
  const form = new FormData();
  form.append("audio", recording.blob);
  form.append("seconds", String(Math.max(AUDIO.minSeconds, Math.round(recording.seconds))));
  try {
    const answer = await withTimeout(transcribe({ data: form }));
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
) {
  const [held, setHeld] = useState<Held | null>(null);
  const latest = useRef(recording);
  latest.current = recording;
  const mine = held && held.of === recording ? held : null;

  /** Which run is wanted: an answer to an older or cleared one is dropped. */
  const token = useRef(0);

  const run = useCallback(async () => {
    if (!recording) return;
    const ticket = ++token.current;
    const since = Date.now();
    setHeld({ of: recording, since, result: null });
    const { result, speech, proposals } = await search(recording, body);
    if (ticket !== token.current || latest.current !== recording) return;
    setHeld({ of: recording, since, result });
    if (!("code" in result)) onSpeech?.(speech, proposals, result.lastWord);
  }, [recording, body, onSpeech]);

  const clear = useCallback(() => {
    token.current++;
    setHeld(null);
  }, []);

  return {
    searching: mine !== null && mine.result === null,
    since: mine?.since ?? null,
    result: mine?.result ?? null,
    run,
    clear,
  };
}

export type ErrorSearchState = ReturnType<typeof useErrorSearch>;
