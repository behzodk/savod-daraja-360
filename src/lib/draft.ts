/** The unfinished session: its rules, its storage and the hook that keeps the two together. */
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { z } from "zod";

import { tokenize } from "./score";
import {
  LIMITS,
  type AnswerPoint,
  type Assessment,
  type Draft,
  type Mark,
  type Passage,
  type ProposedMark,
  type SessionStep,
  type Space,
  type Speech,
} from "./types";

export const DRAFT_MAX_AGE = 24 * 60 * 60 * 1000;
/** Hidden for longer than this, the clock stops at the moment the page was hidden. */
export const HIDDEN_PAUSE = 5000;

// ---------------------------------------------------------------- rules

export function newDraft(
  space: Space,
  studentId: string,
  setup: Draft["setup"] = "paper",
  now = Date.now(),
): Draft {
  return {
    version: 1,
    id: crypto.randomUUID(),
    space,
    studentId,
    step: "text",
    setup,
    passage: null,
    elapsedMs: 0,
    runningSince: null,
    pauses: 0,
    lastWord: null,
    marks: [],
    retell: null,
    answers: [],
    targetWcpm: null,
    note: "",
    startedAt: new Date(now).toISOString(),
  };
}

export function elapsedAt(draft: Draft, now: number): number {
  return (
    draft.elapsedMs + (draft.runningSince === null ? 0 : Math.max(0, now - draft.runningSince))
  );
}

/** The same session with the running time added up to `now`: what is written to storage. */
export function settle(draft: Draft, now: number): Draft {
  if (draft.runningSince === null) return draft;
  return { ...draft, elapsedMs: elapsedAt(draft, now), runningSince: now };
}

/** The same text as the one in the session: a text edited since then is not. */
export function sameText(a: Passage | null, b: Passage): boolean {
  return a !== null && a.id === b.id && a.body === b.body;
}

/** Something would be lost by choosing another text. */
export function hasObservations(draft: Draft): boolean {
  return (
    draft.marks.length > 0 ||
    draft.elapsedMs > 0 ||
    draft.runningSince !== null ||
    draft.lastWord !== null ||
    draft.retell !== null ||
    draft.answers.some((a) => a !== null)
  );
}

export type DraftAction =
  | { type: "quizAttempt"; index: number; right: boolean }
  | { type: "spelling"; value?: Draft["spelling"] }
  | { type: "setup"; setup: Draft["setup"] }
  /** Another text clears marks, times, retelling and answers. */
  | { type: "passage"; passage: Passage; targetWcpm: number | null }
  | { type: "step"; step: SessionStep }
  | { type: "start"; now: number }
  | { type: "pause"; at: number }
  | { type: "resume"; now: number }
  /** Another reading of the same text: its own time, marks and last word. */
  | { type: "restart"; now: number }
  | { type: "seconds"; seconds: number }
  /** -1: not one word was read. */
  | { type: "lastWord"; word: number }
  | { type: "marks"; marks: Mark[] }
  /** Timings and proposals from the recording; undefined clears them. */
  | { type: "speech"; speech: Speech | undefined; proposals?: ProposedMark[]; lastWord?: number }
  /** The teacher has answered this proposal; without a word, all that are left. */
  | { type: "answered"; word?: number }
  | { type: "retell"; retell: boolean[] | null }
  | { type: "answers"; answers: (AnswerPoint | null)[] };

/** The timings, and a corrected time, belong to one reading: more reading makes them stale. */
function freshReading(draft: Draft): Draft {
  const rest = { ...draft };
  delete rest.speech;
  delete rest.timeByTeacher;
  delete rest.proposals;
  return rest;
}

function withProposals(draft: Draft, proposals: ProposedMark[] = []): Draft {
  const rest = { ...draft };
  delete rest.proposals;
  return proposals.length ? { ...rest, proposals } : rest;
}

function withSpeech(draft: Draft, speech: Speech | undefined): Draft {
  const rest = { ...draft };
  delete rest.speech;
  if (!speech) return rest;
  return {
    ...rest,
    speech: draft.timeByTeacher ? { ...speech, timeByTeacher: true } : speech,
  };
}

export function reducer(draft: Draft, action: DraftAction): Draft {
  switch (action.type) {
    case "quizAttempt": {
      const { index, right } = action;
      if (!draft.passage?.questions[index]) return draft;
      const outcomes = draft.quizOutcomes?.slice() ?? draft.answers.map(() => null);
      if (outcomes[index] === "pending") {
        outcomes[index] = right ? "hinted" : "missed";
        return { ...draft, quizOutcomes: outcomes };
      }
      // Completed attempts and teacher scores must never be overwritten by practice.
      if (outcomes[index] || draft.answers[index]) return draft;
      outcomes[index] = right ? "first" : "pending";
      const answers = draft.answers.slice();
      answers[index] = right ? "full" : "no";
      return { ...draft, answers, quizOutcomes: outcomes };
    }
    case "spelling":
      return { ...draft, spelling: action.value };
    case "setup":
      return { ...draft, setup: action.setup };
    case "passage": {
      const { passage, targetWcpm } = action;
      if (sameText(draft.passage, passage)) return { ...draft, passage, targetWcpm };
      return {
        ...freshReading(draft),
        spelling: undefined,
        quizOutcomes: undefined,
        passage,
        targetWcpm,
        elapsedMs: 0,
        runningSince: null,
        pauses: 0,
        lastWord: null,
        marks: [],
        retell: null,
        answers: passage.questions.map(() => null),
      };
    }
    case "step":
      return { ...draft, step: action.step };
    case "start":
    case "resume":
      if (draft.runningSince !== null) return draft;
      return {
        ...freshReading(draft),
        runningSince: action.now,
        pauses: draft.pauses + (action.type === "resume" ? 1 : 0),
      };
    case "restart":
      return {
        ...freshReading(draft),
        spelling: undefined,
        quizOutcomes: undefined,
        elapsedMs: 0,
        runningSince: action.now,
        retell: null,
        answers: draft.answers.map(() => null),
        pauses: 0,
        lastWord: null,
        marks: [],
      };
    case "pause":
      if (draft.runningSince === null) return draft;
      return { ...draft, elapsedMs: elapsedAt(draft, action.at), runningSince: null };
    case "seconds":
      return withSpeech(
        { ...draft, elapsedMs: action.seconds * 1000, runningSince: null, timeByTeacher: true },
        draft.speech,
      );
    case "lastWord":
      return { ...draft, lastWord: action.word };
    case "marks":
      return { ...draft, marks: action.marks };
    case "speech":
      return withProposals(
        withSpeech(
          { ...draft, lastWord: draft.lastWord ?? action.lastWord ?? null },
          action.speech,
        ),
        action.proposals,
      );
    case "answered":
      return withProposals(
        draft,
        action.word === undefined ? [] : draft.proposals?.filter((p) => p.word !== action.word),
      );
    case "retell":
      return { ...draft, retell: action.retell };
    case "answers":
      return { ...draft, answers: action.answers };
  }
}

export function pauseSentence(pauses: number, lang: "uz" | "en"): string {
  return lang === "en"
    ? `The reading was paused ${pauses} times.`
    : `O‘qish ${pauses} marta to‘xtatildi.`;
}

export function pendingWords(draft: Draft) {
  return (draft.proposals ?? []).filter(
    (p) => p.word <= (draft.lastWord ?? Infinity) && !draft.marks.some((m) => m.word === p.word),
  );
}

/** The record to save. It does not change the draft, so saving again gives the same row. */
/**
 * Words up to the last one read that neither the analysis placed nor the teacher marked. On paper
 * the teacher marks while listening; on screen they would count as correct unheard.
 */
export function needsListening(draft: Draft): boolean {
  if (draft.setup !== "device" || draft.lastWord === null) return false;
  const marked = new Set(draft.marks.map((m) => m.word));
  const placed = draft.speech?.timings.map(Boolean).lastIndexOf(true) ?? -1;
  for (let word = placed + 1; word <= draft.lastWord; word++) if (!marked.has(word)) return true;
  return false;
}

export function toAssessment(draft: Draft, lang: "uz" | "en", now = Date.now()): Assessment {
  if (pendingWords(draft).length) throw new Error("Review flagged words before scoring");
  const passage = draft.passage!;
  const words = tokenize(passage.body).length;
  const lastWord =
    draft.lastWord === null || draft.lastWord < 0 ? null : Math.min(draft.lastWord, words - 1);
  // Down to a tenth: 16.96 s must not turn into the 17 the clock never showed.
  const seconds = Math.min(LIMITS.seconds, Math.floor(elapsedAt(draft, now) / 100) / 10);
  const note = [draft.note, draft.pauses > 0 ? pauseSentence(draft.pauses, lang) : ""]
    .filter(Boolean)
    .join("\n")
    .slice(0, LIMITS.note);
  return {
    id: draft.id,
    studentId: draft.studentId,
    passage: {
      ...passage,
      ...(draft.spelling && { spelling: draft.spelling }),
      ...(draft.quizOutcomes && { quizOutcomes: draft.quizOutcomes }),
    },
    seconds,
    lastWord,
    marks: draft.marks.filter((m) => lastWord !== null && m.word <= lastWord),
    retell: draft.retell,
    answers: draft.answers,
    targetWcpm: draft.targetWcpm,
    note,
    assessedAt: draft.startedAt,
    ...(draft.speech && { speech: draft.speech }),
  };
}

// ---------------------------------------------------------------- storage

const PREFIX = "savod:draft:1:";

export const draftKey = (userId: string, studentId: string) => `${PREFIX}${userId}:${studentId}`;

function storage(space: Space): Storage | null {
  try {
    return space === "demo" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

const text = z.string();
const seconds = z.number().min(0);
const index = z.number().int().min(0);
const speech = z.object({
  model: text,
  timings: z.array(z.object({ start: seconds, end: seconds }).nullable()),
  repeats: z.array(
    z.object({ word: index, said: text, start: seconds.nullable(), end: seconds.nullable() }),
  ),
  pauses: z.array(z.object({ beforeWord: index, seconds })),
  restartedFrom: seconds.optional(),
  timeByTeacher: z.literal(true).optional(),
});
const schema = z.object({
  version: z.literal(1),
  id: text,
  space: z.enum(["app", "demo"]),
  studentId: text,
  step: z.enum(["text", "read", "quiz", "check", "understand"]),
  setup: z.enum(["paper", "device"]),
  passage: z
    .object({
      id: text,
      title: text,
      grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
      body: text,
      events: z.array(text),
      questions: z.array(
        z.object({
          ask: text,
          answer: text,
          kind: z.enum(["literal", "inference", "vocabulary"]),
        }),
      ),
    })
    .nullable(),
  elapsedMs: z.number().min(0),
  runningSince: z.number().nullable(),
  pauses: z.number().int().min(0),
  lastWord: z.number().int().min(-1).nullable(),
  marks: z.array(
    z.object({
      word: z.number().int().min(0),
      kind: z.enum(["misread", "skipped", "self-corrected"]),
      said: text.optional(),
      fromSpeech: z.literal(true).optional(),
    }),
  ),
  retell: z.array(z.boolean()).nullable(),
  answers: z.array(z.enum(["full", "partial", "no"]).nullable()),
  targetWcpm: z.number().nullable(),
  note: text,
  startedAt: text,
  quizOutcomes: z.array(z.enum(["first", "pending", "hinted", "missed"]).nullable()).optional(),
  spelling: z.object({ expected: text, written: text }).optional(),
  speech: speech.optional(),
  // A bad list costs only the proposals, never the session.
  proposals: z
    .array(z.object({ word: index, kind: z.enum(["misread", "skipped"]), said: text.optional() }))
    .optional()
    .catch(undefined),
  timeByTeacher: z.literal(true).optional(),
  /** There was a recording; the audio itself is never stored. */
  recorded: z.boolean().optional(),
  /** The page stopped the clock and the teacher has not started it again. */
  interrupted: z.boolean().optional(),
});

export interface Loaded {
  draft: Draft;
  /** The page went away while the clock was running. */
  wasRunning: boolean;
  recorded: boolean;
}

export function loadDraft(
  space: Space,
  userId: string,
  studentId: string,
  now = Date.now(),
): Loaded | null {
  const store = storage(space);
  const key = draftKey(userId, studentId);
  try {
    const raw = store?.getItem(key);
    if (!raw) return null;
    const {
      recorded = false,
      interrupted = false,
      proposals,
      ...draft
    } = schema.parse(JSON.parse(raw));
    const age = now - Date.parse(draft.startedAt);
    if (
      !(age <= DRAFT_MAX_AGE) ||
      draft.space !== space ||
      draft.studentId !== studentId ||
      (draft.step !== "text" && !draft.passage)
    ) {
      store?.removeItem(key);
      return null;
    }
    // A transcript can flag a word even when the recognizer returned no timings.
    const words = draft.passage ? tokenize(draft.passage.body).length : 0;
    return {
      draft: withProposals(
        { ...draft, runningSince: null },
        proposals?.filter((p) => p.word < words),
      ),
      wasRunning: draft.runningSince !== null || interrupted,
      recorded,
    };
  } catch {
    try {
      store?.removeItem(key);
    } catch {
      // Storage is off: the session lives in memory.
    }
    return null;
  }
}

export function saveDraft(
  userId: string,
  draft: Draft,
  recorded = false,
  interrupted = false,
): void {
  try {
    storage(draft.space)?.setItem(
      draftKey(userId, draft.studentId),
      JSON.stringify({ ...draft, recorded, interrupted }),
    );
  } catch {
    // Full or blocked storage: the session continues in memory.
  }
}

export function clearDraft(space: Space, userId: string, studentId: string): void {
  try {
    storage(space)?.removeItem(draftKey(userId, studentId));
  } catch {
    // Nothing to clear.
  }
}

/**
 * Writes one session until it is over. Once another tab has removed it (saved or discarded),
 * nothing is written again: a later write could replace the saved result.
 */
export function draftWriter(space: Space, userId: string, studentId: string, stored = false) {
  const key = draftKey(userId, studentId);
  let closed = false;
  const present = () => {
    try {
      return (storage(space)?.getItem(key) ?? null) !== null;
    } catch {
      return false;
    }
  };
  let written = stored;

  /** False once the session is closed. */
  function open(): boolean {
    if (!closed && written && !present()) closed = true;
    return !closed;
  }

  return {
    open,
    write(draft: Draft, recorded: boolean, interrupted: boolean): boolean {
      if (!open()) return false;
      saveDraft(userId, draft, recorded, interrupted);
      written = present();
      return true;
    },
    /** A `storage` event from another tab. True if it closed this session. */
    removed(event: { key: string | null; newValue: string | null }): boolean {
      // No key: the whole storage was cleared.
      const ours = event.key === null || (event.key === key && event.newValue === null);
      if (closed || !written || !ours) return false;
      closed = true;
      return true;
    },
    discard() {
      closed = true;
      clearDraft(space, userId, studentId);
    },
  };
}

// ---------------------------------------------------------------- hook

/**
 * The session of one pupil. Every change is written; while the clock runs it is written every
 * second too. `discard` removes it, after a successful save.
 */
export function useDraft(
  space: Space,
  userId: string,
  studentId: string,
  setup: Draft["setup"] = "paper",
) {
  const [loaded] = useState(() => loadDraft(space, userId, studentId));
  const [draft, dispatch] = useReducer(
    reducer,
    null,
    () => loaded?.draft ?? newDraft(space, studentId, setup),
  );
  const [recorded, setRecorded] = useState(loaded?.recorded ?? false);
  const [writer] = useState(() => draftWriter(space, userId, studentId, loaded !== null));
  const [closedElsewhere, setClosedElsewhere] = useState(false);
  const discarded = useRef(false);
  const hiddenAt = useRef<number | null>(null);
  /** The clock was stopped by the page going away, not by the teacher. */
  const [interrupted, setInterrupted] = useState(loaded?.wasRunning ?? false);
  const current = useRef({ draft, recorded, interrupted });
  current.current = { draft, recorded, interrupted };

  const write = useCallback(
    (now: number) => {
      const { draft, recorded, interrupted } = current.current;
      if (discarded.current || !draft.passage) return;
      // Stored too: the first write after a reload no longer says the clock was running.
      const still = interrupted && draft.runningSince === null;
      if (!writer.write(settle(draft, now), recorded, still)) {
        setClosedElsewhere(true);
      }
    },
    [writer],
  );

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (writer.removed(event)) setClosedElsewhere(true);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [writer]);

  useEffect(() => {
    write(Date.now());
  }, [draft, recorded, interrupted, write]);

  const running = draft.runningSince !== null;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      // While hidden the stored time stays where it was when the page was hidden.
      if (!document.hidden) write(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, write]);

  useEffect(() => {
    function onVisibility() {
      const now = Date.now();
      if (document.hidden) {
        hiddenAt.current = now;
        write(now);
      } else {
        const since = hiddenAt.current;
        hiddenAt.current = null;
        if (since === null || now - since <= HIDDEN_PAUSE) return;
        if (current.current.draft.runningSince !== null) setInterrupted(true);
        dispatch({ type: "pause", at: since });
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [write]);

  const discard = useCallback(() => {
    discarded.current = true;
    writer.discard();
  }, [writer]);
  /** Asked before saving: false if another tab has finished this session. */
  const stillOpen = useCallback(() => {
    const open = writer.open();
    if (!open) setClosedElsewhere(true);
    return open;
  }, [writer]);

  if (interrupted && running) setInterrupted(false);

  return {
    draft,
    dispatch,
    discard,
    stillOpen,
    closedElsewhere,
    loaded,
    recorded,
    setRecorded,
    interrupted,
    setInterrupted,
  };
}
