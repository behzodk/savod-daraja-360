import { useLang, useT } from "@/lib/i18n";
import { normalizeWord } from "@/lib/score";
import type { Activity } from "@/lib/types";

/** Each word once, whatever its capital or apostrophe; a later spelling wins. */
export const uniqueWords = (words: string[]) => [
  ...new Map(words.map((w) => [normalizeWord(w), w])).values(),
];

/** A practice activity; with the child's own missed words when they are its material. */
export function ActivitySteps({ activity, missed }: { activity: Activity; missed: string[] }) {
  const t = useT();
  const { lang } = useLang();
  const words = activity.usesMissedWords ? uniqueWords(missed) : [];
  return (
    <div>
      <h3 className="type-heading">{activity.title[lang]}</h3>
      <p className="text-small text-ink-soft">
        {t(`${activity.minutes} daqiqa`, `${activity.minutes} minutes`)}
      </p>
      <ol className="mt-3 flex max-w-[62ch] list-decimal flex-col gap-2 pl-5">
        {activity.steps[lang].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {words.length > 0 && (
        <div className="mt-4">
          <h4 className="text-small text-ink-soft">
            {t("Mashq uchun so‘zlar", "Words to practise")}
          </h4>
          <ul lang="uz" className="mt-1 flex flex-wrap gap-x-6 gap-y-2 font-reading text-reading">
            {words.map((word) => (
              <li key={word}>{word}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
