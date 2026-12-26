/** What the browser and the server agree on about checking a recording. */

export type SpeechErrorCode =
  | "not-configured"
  | "unauthenticated"
  | "bad-audio"
  | "too-large"
  | "too-long"
  | "no-consent"
  | "daily-limit"
  | "service-limit"
  | "nothing-heard"
  | "timeout"
  | "failed";

/** One word as the service wrote it, times in seconds; null where the service gave none. */
export interface HeardWord {
  text: string;
  start: number | null;
  end: number | null;
  /** 0..1 */
  confidence: number | null;
}

export type TranscribeResult =
  | { ok: true; model: string; words: HeardWord[]; remaining: number }
  | { ok: false; code: SpeechErrorCode };

/** False for punctuation and for sound descriptions such as "[laughs]" or "(cough)". */
export const isSpokenWord = (text: string): boolean =>
  /[\p{L}\p{N}]/u.test(text) && !/^\s*[[(<*].*[\])>*]\W*$/.test(text);

export const AUDIO = {
  minBytes: 1024,
  maxBytes: 4 * 1024 * 1024,
  minSeconds: 1,
  maxSeconds: 240,
  types: ["audio/webm", "audio/mp4", "audio/ogg", "video/webm", "video/mp4"],
} as const;
