/**
 * Domain types shared by both stores, the scoring function and the UI.
 * Raw observations are stored; everything in `Score` is recomputed from them and never stored.
 */

export type Lang = "uz" | "en";
/** "app" is the signed-in product on Supabase, "demo" the in-memory sample class. */
export type Space = "app" | "demo";
export type Grade = 1 | 2 | 3 | 4;
/** ISO 8601 timestamp in UTC. */
export type Timestamp = string;

// ---------------------------------------------------------------- content

export type QuestionKind = "literal" | "inference" | "vocabulary";

export interface Question {
  ask: string;
  /** Expected answer and key for the built-in quiz. */
  answer: string;
  kind: QuestionKind;
}

export interface Passage {
  /** Built-in texts use kebab-case ids, the teacher's own texts use a uuid. */
  id: string;
  title: string;
  grade: Grade;
  /** Paragraphs are separated by newlines. Word indexes come from `tokenize(body)` in score.ts. */
  body: string;
  /** Key events in story order, ticked while the child retells. */
  events: string[];
  questions: Question[];
}

/** What the child needs to work on next. "independent" means ready for a harder text. */
export type Focus = "decoding" | "fluency" | "comprehension" | "independent";

export interface Activity {
  id: string;
  focus: Focus;
  title: Record<Lang, string>;
  minutes: number;
  steps: Record<Lang, string[]>;
  /** True when the child's own missed words are the material. */
  usesMissedWords: boolean;
}

/** An entry on the texts page: a built-in passage or one the teacher wrote. */
export interface Text extends Passage {
  source: "builtin" | "own";
}

// ---------------------------------------------------------------- people

export interface Profile {
  fullName: string;
  school: string;
  /** When the teacher switched on sending recordings to the speech service; null means off. */
  speechConsentAt: Timestamp | null;
}

export interface Class {
  id: string;
  name: string;
  grade: Grade;
  /** Correct words per minute chosen by the teacher. null: not chosen, so fluency is not judged. */
  targetWcpm: number | null;
  archivedAt: Timestamp | null;
  createdAt: Timestamp;
}

export interface Student {
  id: string;
  classId: string;
  /** The only personal data held about a child. */
  name: string;
  /** Number in the class register, from 1. */
  position: number;
  note: string;
  archivedAt: Timestamp | null;
  createdAt: Timestamp;
}

// ---------------------------------------------------------------- observations

export type MarkKind = "misread" | "skipped" | "self-corrected";

export interface Mark {
  /** Zero-based word index in `tokenize(passage.body)`. At most one mark per word. */
  word: number;
  kind: MarkKind;
  /** What the child said instead; only for "misread" and "self-corrected". */
  said?: string;
  /** Set when the mark was proposed from the recording and the teacher accepted it. */
  fromSpeech?: true;
}

/** A mark proposed from the recording. Never scored or stored until the teacher accepts it. */
export interface ProposedMark {
  word: number;
  kind: Extract<MarkKind, "misread" | "skipped">;
  said?: string;
}

export type QuizOutcome = "first" | "pending" | "hinted" | "missed";
export type QuizOutcomes = (QuizOutcome | null)[];

export type AnswerPoint = "full" | "partial" | "no";

// ---------------------------------------------------------------- timing

/** Seconds from the start of the recording. */
export interface WordTiming {
  start: number;
  end: number;
}

/** A word said again, or begun and started over ("chiq-"). Never an error. */
export interface Repeat {
  word: number;
  said: string;
  start: number | null;
  end: number | null;
}

export interface Pause {
  /** The passage word that followed the pause. */
  beforeWord: number;
  seconds: number;
}

/** The rhythm of one checked recording: no audio and none of the words heard. */
export interface Speech {
  model: string;
  /** One entry per passage word. */
  timings: (WordTiming | null)[];
  repeats: Repeat[];
  pauses: Pause[];
  /** The reading was started again: seconds at which the first, abandoned run began. */
  restartedFrom?: number;
  /** The teacher corrected the reading time, so the clock counts, not the measured span. */
  timeByTeacher?: true;
}

/** What the teacher observed in one session: the complete input of `score()`. */
export interface Observation {
  passage: Passage & { quizOutcomes?: QuizOutcomes };
  /** Reading time. 0 means the reading was not timed. */
  seconds: number;
  /** Zero-based index of the last word the child reached; null means no word was read. */
  lastWord: number | null;
  marks: Mark[];
  /** One entry per passage event; null means the retelling was skipped. */
  retell: boolean[] | null;
  /** One entry per passage question; null entries were not asked and do not count. */
  answers: (AnswerPoint | null)[];
  /** The class target on the day, so an old result never changes when the target does. */
  targetWcpm: number | null;
  /** Present when a recording was checked. */
  speech?: Speech;
}

/** A saved session. `passage` is a snapshot: later edits to a text do not touch it. */
export interface Assessment extends Observation {
  /** Pupil responses belong to this assessment snapshot only. */
  passage: Observation["passage"] & { spelling?: Spelling };
  /** Generated in the browser when the session starts, which makes saving idempotent. */
  id: string;
  studentId: string;
  note: string;
  assessedAt: Timestamp;
}

export interface Spelling {
  expected: string;
  written: string;
}

export type SessionStep = "text" | "read" | "quiz" | "check" | "understand";

/** An unfinished session, kept in browser storage so a refresh loses only the recording. */
export interface Draft {
  quizOutcomes?: QuizOutcomes;
  spelling?: Spelling;
  version: 1;
  /** Becomes `Assessment.id`. */
  id: string;
  space: Space;
  studentId: string;
  step: SessionStep;
  /** Where the child reads from: paper, with live marking, or this screen, marked afterwards. */
  setup: "paper" | "device";
  /** null until a text is chosen. */
  passage: Passage | null;
  /** Milliseconds read up to `runningSince`, or in total when the clock is stopped. */
  elapsedMs: number;
  /** `Date.now()` from which the running clock counts on; null when stopped. */
  runningSince: number | null;
  /** How many times the reading was paused and resumed. */
  pauses: number;
  /** null until the teacher taps the last word (or "read to the end"). */
  lastWord: number | null;
  marks: Mark[];
  retell: boolean[] | null;
  answers: (AnswerPoint | null)[];
  targetWcpm: number | null;
  note: string;
  startedAt: Timestamp;
  speech?: Speech;
  /** Proposals from that analysis which the teacher has not answered yet. */
  proposals?: ProposedMark[];
  /** Kept here too, for timings that arrive after the edit. */
  timeByTeacher?: true;
}

// ---------------------------------------------------------------- computed

export type FocusReason =
  // focus is set
  | "accuracy-low"
  | "accuracy-borderline-and-slow"
  | "rate-below-target"
  | "comprehension-low"
  | "accuracy-borderline"
  | "all-met"
  // focus is null: not enough evidence, and this is what is missing
  | "nothing-read"
  | "too-few-words"
  | "no-time"
  | "time-implausible"
  | "no-target"
  | "comprehension-skipped"
  | "comprehension-too-little"
  | "text-unfinished";

/** Things the teacher should know when reading the result, whether or not a focus was found. */
export type Caution =
  | "too-few-words"
  | "no-time"
  | "time-implausible"
  | "no-target"
  | "comprehension-skipped"
  | "comprehension-too-little"
  | "text-unfinished";

export interface MissedWord {
  word: number;
  /** The word as it should be read, without surrounding punctuation. */
  text: string;
  kind: "misread" | "skipped";
  said?: string;
}

export interface Score {
  wordsInText: number;
  wordsRead: number;
  misread: number;
  skipped: number;
  selfCorrected: number;
  /** misread + skipped */
  errors: number;
  /** wordsRead - errors; self-corrections count as correct. */
  correct: number;
  /** 0..1, unrounded. null when no word was read, or the time shows nobody can have listened. */
  accuracy: number | null;
  /** Correct words per minute, unrounded. null when the reading has no believable time. */
  wcpm: number | null;
  /** Seconds. */
  time: {
    /** The measured span when it covers the reading and the teacher set no time, else the clock. */
    used: number;
    clock: number;
    span: number | null;
    /** Span and clock are more than 20% apart. */
    differ: boolean;
  };
  /** Events told plus question points (full 1, partial 0.5). */
  comprehensionPoints: number;
  comprehensionPossible: number;
  /** 0..1, unrounded. null when nothing was asked. */
  comprehension: number | null;
  focus: Focus | null;
  reason: FocusReason;
  cautions: Caution[];
  missed: MissedWord[];
}

// ---------------------------------------------------------------- export

export interface ExportFile {
  format: "savod360";
  version: 1;
  exportedAt: Timestamp;
  profile: Profile;
  classes: Class[];
  students: Student[];
  texts: Passage[];
  assessments: Assessment[];
}

// ---------------------------------------------------------------- limits

/** Input limits. The database checks in the migration enforce the same numbers. */
export const LIMITS = {
  personName: 120,
  school: 160,
  className: 40,
  note: 2000,
  title: 120,
  body: 6000,
  events: 12,
  questions: 10,
  line: 300,
  said: 60,
  marks: 1000,
  speechBytes: 65536,
  speechEntries: 200,
  seconds: 1800,
  targetWcpm: 250,
  position: 999,
  classesPerTeacher: 30,
  studentsPerTeacher: 1000,
  textsPerTeacher: 300,
} as const;
