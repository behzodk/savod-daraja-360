/** Facts in plain words, each of which points at the words that prove it. */
import { useState } from "react";

import type { Insight } from "./insights";
import { useLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SHOWN = 3;

export function InsightList({
  insights,
  active,
  onPoint,
}: {
  insights: Insight[];
  /** The id of the insight being shown on the page. */
  active: string | null;
  /** The insight comes along, so the page can turn to its lens (INSIGHT_LENS). */
  onPoint: (words: number[] | null, insight?: Insight) => void;
}) {
  const t = useT();
  const { lang } = useLang();
  const [all, setAll] = useState(false);
  if (insights.length === 0) return null;
  const rest = insights.length - SHOWN;
  const point = (insight: Insight) => onPoint(insight.words.length ? insight.words : null, insight);
  return (
    <div>
      <ul className="flex flex-col divide-y divide-rule border-y border-rule">
        {insights.slice(0, all ? insights.length : SHOWN).map((insight) => (
          <li key={insight.id}>
            <button
              type="button"
              aria-pressed={active === insight.id}
              // A pointer toggles; the keyboard only shows, and Escape lets go.
              onClick={(e) =>
                e.detail > 0 && active === insight.id ? onPoint(null) : point(insight)
              }
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && point(insight)}
              onKeyDown={(e) => e.key === "Escape" && onPoint(null)}
              className={cn(
                "w-full cursor-pointer border-l-[3px] border-transparent py-3 pr-2 pl-3 text-left type-insight text-pretty hover:bg-ink-wash",
                active === insight.id && "border-l-ink bg-ink-wash",
              )}
            >
              {insight.text[lang === "uz" ? 0 : 1]}
            </button>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="min-h-11 cursor-pointer text-small underline underline-offset-4"
        >
          {all
            ? t("Kamroq ko‘rsatish", "Show fewer")
            : t(`Yana ${rest} ta kuzatuv`, `${rest} more observations`)}
        </button>
      )}
    </div>
  );
}
