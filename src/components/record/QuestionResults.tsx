import { CircleCheck, CircleX, Clock, Lightbulb } from "lucide-react";
import { useT } from "@/lib/i18n";
import type { Observation, QuizOutcomes } from "@/lib/types";

export function QuestionResults({
  passage,
  answers,
  outcomes,
  showKey = false,
}: Pick<Observation, "passage" | "answers"> & { outcomes?: QuizOutcomes; showKey?: boolean }) {
  const t = useT();
  const badges = {
    first: [
      CircleCheck,
      t("Birinchi urinishda to‘g‘ri", "Correct on first try"),
      "bg-[#eee8ff] text-[#5133ad]",
    ],
    hinted: [
      Lightbulb,
      t("Yordamdan so‘ng to‘g‘ri", "Correct after a hint"),
      "bg-[#fff2cb] text-[#764009]",
    ],
    missed: [
      CircleX,
      t("Ikkinchi urinishda ham xato", "Still incorrect after a hint"),
      "bg-pen-wash text-pen",
    ],
    pending: [
      Clock,
      t("Yordam berildi, qayta urinmadi", "Hint shown, no retry yet"),
      "bg-[#e0f0ff] text-[#3153a3]",
    ],
  } as const;
  const grades = {
    full: t("To‘g‘ri", "Correct"),
    partial: t("Qisman", "Partial"),
    no: t("Xato", "Incorrect"),
  };
  return (
    <section className="rounded-dock bg-paper p-4">
      <h3 className="font-semibold">{t("Savollar bo‘yicha natijalar", "Question results")}</h3>
      {outcomes && (
        <p className="mt-1 text-small text-ink-soft">
          {t(
            "Ball birinchi javob asosida hisoblanadi. Qayta urinishlar ballga ta’sir qilmaydi.",
            "Only the first attempt counts toward the quiz score.",
          )}
        </p>
      )}
      <ol className="mt-2 divide-y">
        {passage.questions.map((q, i) => {
          const outcome = outcomes?.[i];
          const grade = answers[i];
          const badge = outcome && badges[outcome];
          const Icon = badge && badge[0];
          const label = grade ? grades[grade] : t("Javobsiz", "Unanswered");
          const edited = outcome && grade !== (outcome === "first" ? "full" : "no");
          return (
            <li
              key={i}
              className="flex flex-col items-start gap-2 py-3 last:pb-0 sm:flex-row sm:justify-between sm:gap-4"
            >
              <div className="min-w-0 break-words">
                <p lang="uz">
                  {i + 1}. {q.ask}
                </p>
                {(showKey || outcome === "missed" || (!outcome && grade === "no")) && (
                  <p className="mt-1 text-small text-ink-soft">
                    {t("To‘g‘ri javob", "Expected answer")} — <span lang="uz">{q.answer}</span>
                  </p>
                )}
                {edited && (
                  <p className="text-small text-ink-soft">
                    {t("O‘qituvchi bahosi", "Teacher assessment")} — {label}
                  </p>
                )}
              </div>
              {badge && Icon ? (
                <span
                  className={
                    badge[2] +
                    " inline-flex items-center gap-2 rounded-action px-3 py-1.5 text-small font-medium sm:shrink-0"
                  }
                >
                  <Icon aria-hidden size={17} />
                  {badge[1]}
                </span>
              ) : (
                <strong className="text-small shrink-0">{label}</strong>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
