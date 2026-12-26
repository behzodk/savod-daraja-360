/** The paid speech-to-text call and every check in front of it. */
import {
  AUDIO,
  isSpokenWord,
  type HeardWord,
  type SpeechErrorCode,
  type TranscribeResult,
} from "./speech";

const ENDPOINT = "https://api.elevenlabs.io/v1/speech-to-text";
const TIMEOUT_MS = 25_000;
const MODELS = ["scribe_v2", "scribe_v3"];

interface ServiceWord {
  type?: string;
  text?: unknown;
  start?: unknown;
  end?: unknown;
  logprob?: unknown;
}

const time = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;

const toHeard = (w: ServiceWord): HeardWord[] =>
  w.type === "word" && typeof w.text === "string" && isSpokenWord(w.text)
    ? [
        {
          text: w.text,
          start: time(w.start),
          end: time(w.end),
          confidence:
            typeof w.logprob === "number" && Number.isFinite(w.logprob)
              ? Math.min(1, Math.exp(w.logprob))
              : null,
        },
      ]
    : [];

/** What is used of the teacher's own Supabase client. */
export interface SpeechClient {
  auth: {
    getClaims(): PromiseLike<{ data: { claims: { sub?: string } } | null; error: unknown }>;
  };
  rpc(name: "claim_transcription"): PromiseLike<{ data: unknown; error: unknown }>;
}

const fail = (code: SpeechErrorCode): TranscribeResult => ({ ok: false, code });

/** Checks run cheapest first; the quota is claimed last, right before the paid call. */
export async function transcribeRecording(
  form: FormData,
  {
    apiKey,
    client,
    fetcher = fetch,
    model: wanted,
  }: {
    apiKey: string | undefined;
    client: SpeechClient | null;
    fetcher?: typeof fetch;
    model?: string;
  },
): Promise<TranscribeResult> {
  if (!apiKey || !client) return fail("not-configured");

  const { data: identity, error: identityError } = await client.auth.getClaims();
  if (identityError || !identity?.claims.sub) return fail("unauthenticated");

  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size < AUDIO.minBytes) return fail("bad-audio");
  if (audio.size > AUDIO.maxBytes) return fail("too-large");
  const type = audio.type.split(";")[0].trim().toLowerCase();
  if (!(AUDIO.types as readonly string[]).includes(type)) return fail("bad-audio");
  const seconds = Number(form.get("seconds"));
  if (!(seconds >= AUDIO.minSeconds && seconds <= AUDIO.maxSeconds)) return fail("too-long");

  // If the limit cannot be checked, nothing is sent.
  const claim = await client.rpc("claim_transcription");
  const quota = claim.data as { allowed?: unknown; reason?: unknown; remaining?: unknown } | null;
  if (claim.error || !quota) return fail("failed");
  if (quota.allowed !== true) {
    const reason = quota.reason;
    return fail(
      reason === "no-consent" || reason === "daily-limit" || reason === "service-limit"
        ? reason
        : "failed",
    );
  }

  const model = wanted && MODELS.includes(wanted) ? wanted : MODELS[0];
  if (wanted && wanted !== model) console.error("SPEECH_MODEL is not an allowed model");

  // No passage and no keyterms: they would push the service to correct the child's mistakes.
  const body = new FormData();
  body.append("model_id", model);
  body.append("language_code", "uz");
  body.append("timestamps_granularity", "word");
  body.append("tag_audio_events", "false");
  body.append("diarize", "false");
  body.append("file", audio, `reading.${type.split("/")[1]}`);

  // Status and code only in the logs: never the body, the words or the audio.
  try {
    const response = await fetcher(ENDPOINT, {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.error(`speech-to-text failed: ${response.status}`);
      return fail("failed");
    }
    const result = (await response.json()) as { words?: ServiceWord[] };
    const words = (result.words ?? []).flatMap(toHeard);
    if (words.length === 0) return fail("nothing-heard");
    return { ok: true, model, words, remaining: Number(quota.remaining) || 0 };
  } catch (error) {
    const name = error instanceof Error ? error.name : "unknown";
    console.error(`speech-to-text failed: ${name}`);
    return fail(name === "TimeoutError" || name === "AbortError" ? "timeout" : "failed");
  }
}
