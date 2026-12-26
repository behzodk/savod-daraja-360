/** What a record derives from the pupil's history. All of it comes from raw observations. */
import { findingWhy } from "@/components/finding-copy";
import { activities } from "@/lib/content";
import { score } from "@/lib/score";
import type { Activity, Assessment, Lang, Score } from "@/lib/types";

const oldestFirst = (history: Assessment[]) =>
  [...history].sort((a, b) => a.assessedAt.localeCompare(b.assessedAt) || b.id.localeCompare(a.id));

/**
 * The result as these screens show it. Where the time is impossible nobody listened, so there
 * is no speed, no accuracy and no conclusion, even where marked errors would support one.
 */
export function verdict(result: Score): Score {
  return result.cautions.includes("time-implausible")
    ? { ...result, focus: null, reason: "time-implausible", accuracy: null, wcpm: null }
    : result;
}

/** The result before this one. */
export function previousOf(current: Assessment, history: Assessment[]): Assessment | undefined {
  return oldestFirst(history)
    .filter((a) => a.id !== current.id && a.assessedAt <= current.assessedAt)
    .at(-1);
}

/**
 * The first activity for the focus that the previous record did not show. Worked out from the
 * whole history, so the same record always offers the same one.
 */
export function pickActivity(current: Assessment, history: Assessment[]): Activity | undefined {
  const chain = oldestFirst(history).filter(
    (a) => a.id !== current.id && a.assessedAt <= current.assessedAt,
  );
  let shown: Activity | undefined;
  let picked: Activity | undefined;
  for (const assessment of [...chain, current]) {
    const { focus } = verdict(score(assessment));
    picked = activities.find((a) => a.focus === focus && a.id !== shown?.id);
    shown = picked;
  }
  return picked;
}

/** Correct words a minute, or null when the time cannot be trusted. */
export const ratePoint = (assessment: Assessment): number | null => trustedRate(score(assessment));

export const trustedRate = ({ wcpm, cautions }: Score): number | null =>
  cautions.includes("time-implausible") ? null : wcpm;

/** Why the latest session names nothing to work on, or null when it does. */
export function noFocusReason(
  latest: Assessment,
  classTarget: number | null,
  lang: Lang,
): string | null {
  const result = verdict(score(latest));
  if (result.focus) return null;
  // A result keeps the target of its day: the class may have one by now.
  if (result.reason === "no-target" && classTarget !== null) {
    return lang === "uz"
      ? "Oxirgi tinglashda maqsad qo‘yilmagan edi, shuning uchun ravonlik baholanmadi. Keyingi safar baholanadi."
      : "There was no target at the last session, so pace was not judged. It will be next time.";
  }
  return findingWhy(result, latest.targetWcpm, lang);
}
