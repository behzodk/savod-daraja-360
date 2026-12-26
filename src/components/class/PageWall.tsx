/** The class as a wall of open exercise books, in register order. It never reshuffles. */
import { Link } from "@tanstack/react-router";

import type { ClassWord } from "./class-words";
import { focusName } from "./focus";
import type { RegisterRow } from "./Register";
import { layoutThumb } from "@/components/passage/letters";
import { PageThumb } from "@/components/passage/PageThumb";
import { formatDate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { useSpace } from "@/lib/space";
import type { Focus } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The pupil page gives the reading on its desk the same name, so the miniature opens into it. */
export const PAGE_TRANSITION = "page";

const STALE = 14 * 24 * 60 * 60 * 1000;

const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PageWall({
  rows,
  focus,
  word,
}: {
  rows: RegisterRow[];
  focus?: Focus;
  /** The class word whose pages light up. */
  word?: ClassWord;
}) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const now = Date.now();

  return (
    <>
      {/* Kept in the head: the wall is gone by the time the page opens. */}
      <style href="savod-open-page" precedence="default">
        {`::view-transition-group(*){animation-duration:320ms;animation-timing-function:cubic-bezier(.2,.8,.2,1)}`}
      </style>
      <ol className="pupil-books grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {rows.map(({ student, result }) => {
          const miss = word?.pupils.find((p) => p.studentId === student.id);
          const filtered = !!focus && result?.score.focus !== focus;
          // A page where the chosen word was missed is shown whatever the filter says.
          const dim = !miss && (filtered || !!word);
          // The miniature cuts a long text: a word past the cut cannot be picked out on it.
          const drawn =
            !!miss &&
            layoutThumb(result!.assessment.passage.body).some((w) => w.word === miss.word);
          const stale = result && now - Date.parse(result.assessment.assessedAt) > STALE;
          return (
            <li
              key={student.id}
              data-lit={miss ? "" : undefined}
              inert={filtered && !miss}
              className={cn("flex min-w-0 scroll-mb-40", dim && "opacity-35")}
            >
              <Link
                to="/$space/students/$id"
                params={{ space, id: student.id }}
                viewTransition={!still()}
                onClick={(e) => {
                  // Only the tapped miniature is named.
                  const page = e.currentTarget.querySelector("svg");
                  if (page) page.style.viewTransitionName = PAGE_TRANSITION;
                }}
                className="group flex w-full flex-col items-center gap-1 rounded-dock px-2 py-4 text-center active:bg-ink-wash"
              >
                <span
                  className={cn(
                    "notebook block w-full max-w-[5rem] transition-transform duration-[160ms] group-hover:-translate-y-0.5",
                    miss && "-translate-y-1 outline-3 outline-offset-2 outline-pen",
                  )}
                >
                  <PageThumb
                    observation={result?.assessment ?? null}
                    highlight={drawn ? [miss.word] : undefined}
                  />
                </span>
                <span className="mt-2 line-clamp-2 w-full leading-tight font-[560] break-words">
                  <span className="sr-only">{student.position}</span>
                  {student.name}
                </span>
                {miss ? (
                  <span className="w-full text-small break-words text-pen">
                    {miss.said ? (
                      <>
                        <span className="sr-only">{t("o‘qidi: ", "read as: ")}</span>
                        <span lang="uz" className="font-reading">
                          “{miss.said}”
                        </span>
                      </>
                    ) : miss.kind === "skipped" ? (
                      t("tashlab ketdi", "skipped")
                    ) : (
                      t("boshqacha o‘qidi", "read differently")
                    )}
                  </span>
                ) : (
                  <span className="w-full text-small leading-tight text-ink-soft">
                    {result
                      ? focusName(result.score.focus, lang)
                      : t("Hali tinglanmagan", "Not heard yet")}
                    {stale && (
                      <span className="block tabular-nums">
                        {formatDate(result.assessment.assessedAt, lang, { short: true })}
                      </span>
                    )}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
