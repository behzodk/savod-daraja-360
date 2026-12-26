/**
 * What the landing page shows, worked out from the recorded responses of the speech service.
 * No result is typed here: marks, waits, rates and the machine's misses all come from the
 * fixture through the same code as a real recording.
 */
import fixture from "@/lib/fixtures/speech-real.json";
import { normalizeWord, tokenize } from "@/lib/score";
import { TEST_PASSAGE, testReading, type TestReading } from "@/lib/test-reading";
import { readingInsights } from "@/lib/timing";
import type { Mark, Observation, ProposedMark } from "@/lib/types";

export const CHIPS = ["hesitant", "errors", "perfect", "silence"] as const;
export type Chip = (typeof CHIPS)[number];

/** A response that cannot be read leaves the text without marks, never a picture of a result. */
function read(name: Parameters<typeof testReading>[0]): TestReading {
  try {
    return testReading(name);
  } catch (error) {
    console.error(error);
    return { marks: [], lastWord: null, timings: [], repeats: [], pauses: [] };
  }
}

export const READINGS: Record<Chip, TestReading> = {
  hesitant: read("hesitant"),
  errors: read("errors"),
  perfect: read("perfect"),
  silence: read("silence"),
};

/** The visitor's answer to each proposal, by word. */
export type Decisions = Record<number, boolean>;

export const confirmed = (proposals: ProposedMark[], decisions: Decisions): Mark[] =>
  proposals.filter((p) => decisions[p.word]).map((p) => ({ ...p, fromSpeech: true }));

export const observationOf = (
  reading: TestReading,
  marks: Mark[] = [],
  retell: boolean[] | null = null,
): Observation => ({
  passage: TEST_PASSAGE,
  seconds: 0,
  lastWord: reading.lastWord,
  marks,
  retell,
  answers: [],
  targetWcpm: null,
  speech: reading.speech,
});

export const WORDS = tokenize(TEST_PASSAGE.body).map((token) => token.text);

/** Words a minute over the measured span of one reading. */
export const paceOf = (reading: TestReading): number | null =>
  readingInsights(tokenize(TEST_PASSAGE.body), reading.timings, [], [], []).wordsPerMinute;

export const SILENCE_SECONDS = Number(fixture.readings.silence.spoken.match(/\d+/)?.[0]);

export interface Hearing {
  /** The word in the text. */
  written: string;
  /** What the computer voice was made to say. */
  said: string;
  /** What the service wrote down. */
  wrote: string;
}

const bare = (text: string) => tokenize(text)[0]?.text ?? "";

/** The test with two words changed on purpose: what was said, and what came back. */
function hearing(): { missed: Hearing[]; falseAlarms: Hearing[] } {
  const { spoken, words } = fixture.readings.nonsense_word;
  const reading = read("nonsense_word");
  const wrote = (written: string) =>
    bare(words.find((w) => normalizeWord(bare(w.text)) === normalizeWord(written))?.text ?? "");
  // "avtokus for avtobus; piyola for piyoda"
  const changed = [...spoken.matchAll(/(\S+) for ([^\s;]+)/g)].map(([, said, written]) => ({
    said,
    written,
  }));
  return {
    // Missed: the service wrote the word as it stands in the text, so nothing was proposed.
    missed: changed
      .filter((c) => !reading.marks.some((m) => WORDS[m.word] === c.written))
      .map((c) => ({ ...c, wrote: wrote(c.written) })),
    // Flagged although the voice read it as written.
    falseAlarms: reading.marks
      .filter((m) => m.said && !changed.some((c) => c.written === WORDS[m.word]))
      .map((m) => ({ written: WORDS[m.word], said: WORDS[m.word], wrote: m.said! })),
  };
}

export const HEARING = hearing();
