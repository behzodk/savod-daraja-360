import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AssessmentResult, DemoProfileId, PassageWord } from "./types";
import { demoProfiles, passages, students } from "./data";

interface DraftAssessment {
  studentId: string;
  passageId: string;
  demoProfileId: DemoProfileId;
  words?: PassageWord[];
  durationSeconds?: number;
  wordsPerMinute?: number;
  retellingTranscript?: string;
  inferenceTranscript?: string;
}

interface SavodState {
  draft: DraftAssessment;
  results: AssessmentResult[];
  notes: Record<string, string>;
  setDraft: (d: Partial<DraftAssessment>) => void;
  startDraft: () => void;
  setNote: (studentId: string, note: string) => void;
  saveResult: (r: AssessmentResult) => void;
}

const defaultDraft: DraftAssessment = {
  studentId: "azizbek",
  passageId: "akmal",
  demoProfileId: "fluent_low_comp",
};

export const useSavod = create<SavodState>()(
  persist(
    (set) => ({
      draft: defaultDraft,
      results: [],
      notes: {},
      setDraft: (d) => set((s) => ({ draft: { ...s.draft, ...d } })),
      // Keeps the chosen student and passage, drops everything recorded for the previous child.
      startDraft: () =>
        set(({ draft: { studentId, passageId } }) => {
          const need = students.find((s) => s.id === studentId)?.profile;
          const demo = demoProfiles.find((p) => p.profile === need) ?? demoProfiles[0];
          return { draft: { studentId, passageId, demoProfileId: demo.id } };
        }),
      setNote: (studentId, note) => set((s) => ({ notes: { ...s.notes, [studentId]: note } })),
      saveResult: (r) =>
        set((s) => ({
          results: s.results.some((x) => x.id === r.id)
            ? s.results.map((x) => (x.id === r.id ? r : x))
            : [r, ...s.results],
        })),
    }),
    { name: "savod360-state", version: 1, skipHydration: true },
  ),
);

export function buildAssessmentFromProfile(
  draft: Pick<
    DraftAssessment,
    "demoProfileId" | "words" | "durationSeconds" | "wordsPerMinute" | "retellingTranscript"
  >,
  studentId: string,
  studentName: string,
  passageId: string,
): AssessmentResult {
  const profile = demoProfiles.find((p) => p.id === draft.demoProfileId) ?? demoProfiles[0];
  const passage = passages.find((p) => p.id === passageId) ?? passages[0];

  // Prefer real speech-to-text results captured during the reading stage; fall back
  // to the canned demo profile for stages that are still simulated.
  const words: PassageWord[] =
    draft.words ??
    passage.words.map((w, i) => {
      const event = profile.wordEvents.find((e) => e.index === i);
      return {
        id: `${passage.id}-${i}`,
        text: w.text,
        index: i,
        status: event?.status ?? "correct",
        detectedText: event?.detectedText,
        confidence: event?.confidence,
        startTime: event?.startTime,
      };
    });

  return {
    id: `result-${Date.now()}`,
    studentId,
    studentName,
    passageId,
    passageTitle: passage.title,
    date: new Date().toISOString(),
    durationSeconds: draft.durationSeconds ?? profile.durationSeconds,
    wordsPerMinute: draft.wordsPerMinute ?? profile.wordsPerMinute,
    pauses: profile.pauses,
    words,
    retellingTranscript: draft.retellingTranscript ?? profile.retellingTranscript,
    detectedConcepts: profile.detectedConcepts,
    missingConcepts: profile.missingConcepts,
    detectedRelations: profile.detectedRelations,
    missingRelations: profile.missingRelations,
    inferenceTranscript: profile.inferenceTranscript,
    inferenceCriteria: profile.inferenceCriteria,
    scores: profile.scores,
    // Demo texts open with the demo pupil's first name.
    diagnosis: profile.diagnosis.replace(/^\S+/, studentName.split(" ")[0]),
    recommendation: profile.recommendation,
    profile: profile.profile,
  };
}
