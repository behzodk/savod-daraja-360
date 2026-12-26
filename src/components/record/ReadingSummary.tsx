import { BookOpenText, Gauge, Lightbulb, MessageCircleQuestion } from "lucide-react";
import { QuestionResults } from "./QuestionResults";
import { verdict } from "./record";
import { formatNumber, formatPercent, formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { normalizeWord, readSpeech, score } from "@/lib/score";
import type { Assessment, Spelling } from "@/lib/types";

export function SpellingResult({
  value,
  onChange,
}: {
  value: Spelling;
  onChange?: (next: Spelling) => void;
}) {
  const t = useT();
  const right = normalizeWord(value.written.trim()) === normalizeWord(value.expected);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-action bg-[#fff3d7] px-4 py-3 text-small">
      <strong>{t("Imlo mashqi", "Spelling")}</strong>
      {onChange ? (
        <input
          aria-label={t("Bola yozgan so‘z", "Pupil’s spelling")}
          maxLength={48}
          className="rounded-field border bg-paper px-2 py-1 w-40"
          value={value.written}
          onChange={(e) => onChange({ ...value, written: e.target.value })}
        />
      ) : (
        <span>{value.written}</span>
      )}
      <span>
        {right
          ? t("To‘g‘ri", "Correct")
          : t(`To‘g‘ri yozilishi — ${value.expected}`, `Expected spelling — ${value.expected}`)}
      </span>
    </div>
  );
}

export function ReadingSummary({ assessment }: { assessment: Assessment }) {
  const t = useT();
  const { lang } = useLang();
  const s = verdict(score(assessment));
  const speech = assessment.speech && readSpeech(assessment.speech, s.wordsRead);
  const { questions, spelling } = assessment.passage;
  const answered = questions.filter((_, i) => assessment.answers[i]).length;
  const needsReview = (i: number) => ["no", "partial"].includes(assessment.answers[i] ?? "");
  const missed =
    questions.find((_, i) => assessment.passage.quizOutcomes?.[i] === "missed" && needsReview(i)) ??
    questions.find((_, i) => needsReview(i));
  const cards = [
    [
      MessageCircleQuestion,
      t("Tushunish", "Comprehension"),
      s.comprehension === null ? "—" : formatPercent(s.comprehension),
      (s.comprehensionPossible
        ? t(
            `${formatNumber(s.comprehensionPoints, lang)}/${s.comprehensionPossible} ball`,
            `${formatNumber(s.comprehensionPoints, lang)}/${s.comprehensionPossible} points`,
          )
        : t("Baholanmagan", "Not assessed")) +
        (answered < questions.length
          ? t(
              ` · ${questions.length - answered} ta javobsiz`,
              ` · ${questions.length - answered} unanswered`,
            )
          : ""),
      "bg-[#eee8ff]",
    ],
    [
      BookOpenText,
      t("O‘qish aniqligi", "Accuracy"),
      s.accuracy === null ? "—" : formatPercent(s.accuracy),
      t(
        `${s.wordsRead}/${s.wordsInText} so‘z tekshirildi · ${s.errors} xato`,
        `${s.wordsRead}/${s.wordsInText} words reviewed · ${s.errors} errors`,
      ),
      "bg-[#d9efff]",
    ],
    [
      Gauge,
      t("Bir daqiqada to‘g‘ri o‘qilgan so‘zlar", "Correct words per minute"),
      s.wcpm === null || !s.wordsRead ? "—" : formatRate(s.wcpm),
      t(`${formatNumber(s.time.used, lang)} soniya`, `${formatNumber(s.time.used, lang)} seconds`) +
        (speech
          ? t(
              ` · ${speech.pauses.length} to‘xtash · ${speech.repeats.length} takror`,
              ` · ${speech.pauses.length} pauses · ${speech.repeats.length} repeats`,
            )
          : ""),
      "bg-[#ffe9dc]",
    ],
  ] as const;
  return (
    <section className="mt-4 grid gap-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {cards.map(([Icon, title, value, detail, color]) => (
          <div key={title} className={color + " rounded-dock p-4 flex flex-col"}>
            <div className="flex items-center gap-2 text-small font-semibold">
              <Icon size={19} className="shrink-0" aria-hidden />
              {title}
            </div>
            <strong className="mt-auto pt-2 text-3xl">{value}</strong>
            <p className="text-small">{detail}</p>
          </div>
        ))}
      </div>
      {assessment.passage.quizOutcomes && (
        <QuestionResults
          passage={assessment.passage}
          answers={assessment.answers}
          outcomes={assessment.passage.quizOutcomes}
        />
      )}
      {spelling && <SpellingResult value={spelling} />}
      {s.missed.length > 0 && (
        <details className="rounded-action bg-paper p-3">
          <summary className="cursor-pointer font-medium">
            {t(
              `${s.misread} ta boshqacha o‘qilgan · ${s.skipped} ta tashlab ketilgan`,
              `${s.misread} read differently · ${s.skipped} skipped`,
            )}
          </summary>
          <ul className="mt-2 flex flex-wrap gap-2">
            {s.missed.map((m) => (
              <li key={m.word} className="rounded-field bg-pen-wash px-2 py-1 break-all">
                {m.text} →{" "}
                {m.kind === "skipped"
                  ? t("Tashlab ketdi", "Skipped")
                  : m.said || t("Boshqacha o‘qidi", "Misread")}
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="rounded-dock bg-paper p-4">
        <h2 className="mb-1 flex items-center gap-2 font-semibold">
          <Lightbulb aria-hidden size={20} color="#7642cb" />
          {t("O‘qituvchiga tavsiya", "Teacher suggestions")}
        </h2>
        <p>
          {missed
            ? t(
                `“${missed.ask}” savoliga qayting. O‘quvchi javobiga dalil bo‘lgan gapni matndan topib, o‘z so‘zlari bilan tushuntirsin.`,
                `Revisit “${missed.ask}”. Ask the pupil to point to a sentence that supports their answer and explain it in their own words.`,
              )
            : answered < questions.length || !answered
              ? t(
                  "Hikoyani tugatib, asosiy voqeani o‘z so‘zlari bilan aytib berishini so‘rang.",
                  "Finish the story and ask the pupil to retell the main event in their own words.",
                )
              : t(
                  "Hikoya boshqacha qanday tugashi mumkin? O‘quvchi o‘z javobini matndagi voqea bilan asoslasin.",
                  "Ask for a different ending and have the pupil support it with one event from the story.",
                )}
        </p>
        {s.missed.length > 0 && (
          <p className="mt-1">
            {t(
              `“${s.missed[0].text}” so‘zini bo‘g‘inlarga ajratib o‘qing, keyin butun gapni birga o‘qing.`,
              `Sound out “${s.missed[0].text}” in syllables, then read the full sentence together.`,
            )}
          </p>
        )}
        {s.wcpm !== null &&
          s.wordsRead > 0 &&
          assessment.targetWcpm &&
          s.wcpm < assessment.targetWcpm && (
            <p className="mt-1">
              {t(
                "Bir gapni ifodali o‘qib bering. O‘quvchi shu ohangda takrorlasin.",
                "Model one sentence with natural phrasing. Have the pupil echo it.",
              )}
            </p>
          )}
      </div>
    </section>
  );
}
