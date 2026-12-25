import type { AssessmentResult, AssessmentScores, Passage, ProfileNeed, Student } from "./types";

export type Level = "good" | "watch" | "help";

export const levelOf = (score: number): Level =>
  score >= 80 ? "good" : score >= 60 ? "watch" : "help";

export const levelLabel: Record<Level, string> = {
  good: "Yaxshi",
  watch: "E’tibor kerak",
  help: "Yordam kerak",
};

export const levelClass: Record<Level, string> = {
  good: "bg-good-soft text-good",
  watch: "bg-watch-soft text-foreground",
  help: "bg-help-soft text-help",
};

export const skills: { key: keyof AssessmentScores; label: string; short: string }[] = [
  { key: "decoding", label: "Dekodlash", short: "Dekod." },
  { key: "fluency", label: "Ravonlik", short: "Ravon." },
  { key: "comprehension", label: "Tushunish", short: "Tush." },
];

export const needIds = ["decoding", "fluency", "comprehension", "retest", "independent"] as const;
export type NeedId = (typeof needIds)[number];

export const needs: Record<
  NeedId,
  { profile: ProfileNeed; label: string; focus: string; practice: string }
> = {
  decoding: {
    profile: "Dekodlash yordami kerak",
    label: "Dekodlash",
    focus: "So‘zlarni tanish",
    practice: "So‘zlarni tanish mashqi",
  },
  fluency: {
    profile: "Ravonlik yordami kerak",
    label: "Ravonlik",
    focus: "Gaplarni mazmunli bo‘lib o‘qish",
    practice: "Takroriy o‘qish mashqi",
  },
  comprehension: {
    profile: "Tushunish yordami kerak",
    label: "Tushunish",
    focus: "Sabab va natijani bog‘lash",
    practice: "Sabab-natija zanjiri",
  },
  retest: {
    profile: "Qayta baholash kerak",
    label: "Qayta baholash",
    focus: "Natija yo‘q",
    practice: "Qayta baholash",
  },
  independent: {
    profile: "Mustaqil o‘quvchi",
    label: "Mustaqil",
    focus: "Mustaqil o‘qiydi",
    practice: "Qiyinroq matn taklif qiling",
  },
};

export const needOf = (profile: ProfileNeed): NeedId =>
  needIds.find((id) => needs[id].profile === profile) ?? "retest";

export const needsSupport = (s: Student) => !["independent", "retest"].includes(needOf(s.profile));

/** Lowest of the three scores, used to put the pupils who struggle most first. */
export const lowestScore = (s: Student) =>
  s.scores ? Math.min(...Object.values(s.scores)) : Infinity;

const months = "yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr".split(
  " ",
);

// Browsers disagree on the "uz" locale, and server and client must print the same text.
export function formatDate(iso?: string): string {
  if (!iso) return "—";
  const [, month, day] = iso.slice(0, 10).split("-").map(Number);
  return `${day}-${months[month - 1]}`;
}

export type ConceptAnalysis = Pick<
  AssessmentResult,
  "detectedConcepts" | "missingConcepts" | "detectedRelations" | "missingRelations"
>;

/** The demo analysis covers one passage only; for the others there is nothing to compare. */
export const hasConceptAnalysis = (passage: Passage, a: ConceptAnalysis) =>
  passage.expectedConcepts.every(
    (c) => a.detectedConcepts.includes(c.id) || a.missingConcepts.includes(c.id),
  );
