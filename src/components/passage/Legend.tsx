/** What the marks on this page mean: only those that are there, each with a drawn sample. */
import type { ReactNode } from "react";

import type { Lens } from "./letters";
import { Strokes } from "./Strokes";
import { useT } from "@/lib/i18n";
import type { Mark, ProposedMark, Speech } from "@/lib/types";

export function Legend({
  lens,
  marks,
  proposals,
  speech,
}: {
  lens: Lens;
  marks: Mark[];
  proposals?: ProposedMark[];
  speech?: Speech;
}) {
  const t = useT();
  // The meaning lens names what was told in the list under the text.
  if (lens === "meaning") return null;
  const has = (kind: Mark["kind"]) => marks.some((m) => m.kind === kind);
  const items: [string, ReactNode, ReactNode][] = [];
  const add = (on: unknown, key: string, sample: ReactNode, label: ReactNode) => {
    if (on) items.push([key, sample, label]);
  };

  add(
    lens === "rhythm" && speech,
    "strokes",
    <Strokes count={5} />,
    t("5 ta tayoqcha = 1 soniya", "5 strokes = 1 second"),
  );
  add(
    speech?.pauses.length,
    "wait",
    <span className="inline-block h-3.5 w-6 rounded-mark border-b border-marker-ink bg-marker" />,
    t("Kutib qoldi", "Waited"),
  );
  add(
    has("misread"),
    "misread",
    <span className="inline-block h-0.5 w-6 -rotate-2 bg-pen" />,
    t("Boshqacha o‘qidi", "Read differently"),
  );
  add(
    has("skipped"),
    "skipped",
    <span className="relative text-pencil">
      so‘z
      <span className="absolute top-1/2 -right-1 -left-1 h-0.5 -rotate-6 bg-pen" />
    </span>,
    t("Tashlab ketdi", "Skipped"),
  );
  add(
    has("self-corrected"),
    "fixed",
    <svg viewBox="0 0 9 12" className="h-3 w-[9px] text-pen" fill="none">
      <path d="M7 1V7C7 11 2 11 2 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>,
    t("O‘zi tuzatdi", "Self-corrected"),
  );
  add(
    speech?.repeats.length,
    "repeat",
    <svg viewBox="0 0 12 12" className="size-3" fill="none">
      <path
        d="M3 10C0 7 1 2 6 2s6 5 3 7M9 9V5.5M9 9h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>,
    t("Qaytardi", "Repeated"),
  );
  add(
    proposals?.length,
    "proposal",
    <span className="inline-block w-6 border-b-[1.5px] border-dashed border-pencil" />,
    t("Taklif, tasdiqlanmagan", "Suggested, not confirmed"),
  );

  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-small text-ink-soft">
      {items.map(([key, sample, label]) => (
        <li key={key} className="inline-flex items-center gap-2">
          <span aria-hidden className="inline-flex text-ink">
            {sample}
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}
