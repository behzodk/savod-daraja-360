import { useState } from "react";

import { cautionText, findingWhy } from "@/components/finding-copy";
import { ratePoint } from "@/components/record/record";
import { formatDate, formatNumber, formatPercent, formatRate, wholeSeconds } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Assessment, Score } from "@/lib/types";

/** The reason, the measurements in sentences and what to keep in mind: one block. */
export function WhyBlock({
  score,
  assessment,
  previous,
}: {
  /** Already passed through `verdict`. */
  score: Score;
  assessment: Assessment;
  previous?: Assessment;
}) {
  const t = useT();
  const { lang } = useLang();
  // Open beside the activity on a wide screen, closed on a phone.
  const [open] = useState(() => window.matchMedia("(min-width: 64rem)").matches);
  const { wordsRead, correct, accuracy, wcpm, selfCorrected, comprehensionPossible } = score;
  const target = assessment.targetWcpm;
  const before = previous ? ratePoint(previous) : null;

  const measures = [
    accuracy === null
      ? t("Aniqlik o‘lchanmadi.", "Accuracy was not measured.")
      : t(
          `${wordsRead} so‘zdan ${correct} tasi to‘g‘ri: aniqlik ${formatPercent(accuracy)}.`,
          `${correct} of ${wordsRead} words correct: accuracy ${formatPercent(accuracy)}.`,
        ),
    selfCorrected > 0 &&
      t(
        `${selfCorrected} ta so‘zni o‘zi tuzatdi, ular to‘g‘ri hisoblandi.`,
        `${selfCorrected} words were self-corrected and count as correct.`,
      ),
    wcpm === null
      ? t("Ravonlik o‘lchanmadi.", "Pace was not measured.")
      : t(
          `${wholeSeconds(score.time.used)} soniyada ${correct} ta to‘g‘ri so‘z: bir daqiqada ${formatRate(wcpm)} ta${target ? `, maqsad ${target}` : ""}.`,
          `${correct} correct words in ${wholeSeconds(score.time.used)} seconds: ${formatRate(wcpm)} a minute${target ? `, target ${target}` : ""}.`,
        ),
    wcpm !== null &&
      previous &&
      before !== null &&
      t(
        `O‘tgan safar (${formatDate(previous.assessedAt, "uz")}) bir daqiqada ${formatRate(before)} ta edi.`,
        `Last time (${formatDate(previous.assessedAt, "en")}) it was ${formatRate(before)} a minute.`,
      ),
    comprehensionPossible === 0
      ? t("Tushunish o‘lchanmadi.", "Understanding was not measured.")
      : t(
          `Hikoya va savollar: ${comprehensionPossible} balldan ${formatNumber(score.comprehensionPoints, "uz")} ball.`,
          `Retelling and questions: ${formatNumber(score.comprehensionPoints, "en")} of ${comprehensionPossible} points.`,
        ),
  ].filter((line): line is string => !!line);
  const cautions = score.cautions.filter((c) => c !== score.reason);

  return (
    <details open={open} className="group border-y border-rule">
      <summary className="flex min-h-12 cursor-pointer items-center type-heading underline-offset-4 hover:underline">
        {t("Nega shunday xulosa?", "Why this conclusion?")}
      </summary>
      <div className="flex max-w-[62ch] flex-col gap-3 pb-4">
        <p className="text-lead">{findingWhy(score, target, lang)}</p>
        <ul className="flex flex-col gap-1 tabular-nums">
          {measures.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        {cautions.length > 0 && (
          <ul className="flex flex-col gap-1 text-small text-ink-soft">
            {cautions.map((c) => (
              <li key={c}>{cautionText(c, lang)}</li>
            ))}
          </ul>
        )}
        <p className="text-small text-ink-soft">
          {t(
            "Bu bitta o‘qish natijasi. Chegaralar o‘zbek sinflarida hali sinovdan o‘tmagan, oxirgi xulosa sizniki.",
            "This is one reading. The thresholds have not yet been validated in Uzbek classrooms; the final judgement is yours.",
          )}
        </p>
      </div>
    </details>
  );
}
