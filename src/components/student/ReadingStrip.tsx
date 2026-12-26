/** Every reading as a small page. Tapping two sets them side by side; the date opens one. */
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { focusName } from "@/components/class/focus";
import { PageThumb } from "@/components/passage/PageThumb";
import { prefersReducedMotion } from "@/components/passage/useFlip";
import { verdict } from "@/components/record/record";
import { formatDate, formatPercent, formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { keys } from "@/lib/queries";
import { score } from "@/lib/score";
import { useSpace } from "@/lib/space";
import type { Assessment } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ReadingStrip({
  assessments,
  pair,
  onPair,
}: {
  /** Newest first. */
  assessments: Assessment[];
  /** Earlier, then later. null with a single reading. */
  pair: [string, string] | null;
  onPair: (pair: [string, string]) => void;
}) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const client = useQueryClient();
  const list = useRef<HTMLUListElement>(null);
  const [opening, setOpening] = useState<string | null>(null);
  /** The one chosen last stays when the next is tapped. */
  const [last, setLast] = useState(pair?.[1]);
  const oldestFirst = [...assessments].reverse();

  // The newest is the one looked for: start at that end.
  useEffect(() => {
    if (list.current) list.current.scrollLeft = list.current.scrollWidth;
  }, []);

  function choose(id: string) {
    if (!pair || pair.includes(id)) return;
    const keep = pair.find((p) => p === last) ?? pair[1];
    const next = [keep, id].sort(
      (a, b) => oldestFirst.findIndex((x) => x.id === a) - oldestFirst.findIndex((x) => x.id === b),
    ) as [string, string];
    setLast(id);
    onPair(next);
  }

  return (
    <ul
      ref={list}
      aria-label={t("Tinglashlar", "Sessions")}
      className="flex gap-4 overflow-x-auto p-1.5"
    >
      {oldestFirst.map((a) => {
        const result = verdict(score(a));
        const at = pair?.indexOf(a.id) ?? -1;
        const date = formatDate(a.assessedAt, lang, { short: true });
        const rate =
          result.wcpm === null
            ? null
            : t(`${formatRate(result.wcpm)} so‘z/daq.`, `${formatRate(result.wcpm)} words/min`);
        const rest = [
          focusName(result.focus, lang),
          result.accuracy !== null &&
            t(
              `aniqlik ${formatPercent(result.accuracy)}`,
              `accuracy ${formatPercent(result.accuracy)}`,
            ),
          result.comprehension !== null &&
            t(
              `tushunish ${formatPercent(result.comprehension)}`,
              `understanding ${formatPercent(result.comprehension)}`,
            ),
        ].filter(Boolean);
        return (
          <li
            key={a.id}
            className="relative flex w-24 shrink-0 flex-col items-center gap-1 text-center"
          >
            <button
              type="button"
              disabled={!pair}
              aria-pressed={pair ? at >= 0 : undefined}
              aria-label={t(
                `${date}, ${a.passage.title}: solishtirishga tanlash`,
                `${date}, ${a.passage.title}: choose to compare`,
              )}
              onClick={() => choose(a.id)}
              className={cn(
                "w-[4.5rem] rounded-mark p-0.5 transition-transform duration-[160ms]",
                pair && "cursor-pointer",
                at >= 0 && "-translate-y-1 outline-[3px] outline-ink",
              )}
            >
              <PageThumb observation={a} transitionName={opening === a.id ? "page" : undefined} />
            </button>
            {pair && (
              <span
                aria-hidden
                className={cn(
                  "rounded-pen px-2 text-small",
                  at >= 0 ? "bg-ink text-paper" : "invisible",
                )}
              >
                {at === 0 ? t("Oldin", "Earlier") : t("Keyin", "Later")}
              </span>
            )}
            <Link
              to="/$space/records/$id"
              params={{ space, id: a.id }}
              viewTransition={!prefersReducedMotion()}
              onClick={() => {
                // Already at hand, so the page it grows into is there at once.
                client.setQueryData([...keys.assessment(space), a.id], a);
                setOpening(a.id);
              }}
              className="inline-flex min-h-11 flex-col items-center justify-center text-small leading-tight"
            >
              <span className="underline underline-offset-4">{date}</span>
              <span lang="uz" className="max-w-24 truncate">
                {a.passage.title}
              </span>
              <span className="tabular-nums">{rate ?? "–"}</span>
              <span className="sr-only">{rest.join(", ")}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
