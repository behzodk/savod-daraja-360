/** Three questions asked of one text, cut into its top edge like index tabs. */
import { useId, useRef } from "react";

import { LENSES, type Lens } from "./letters";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type { Lens };

export function LensTabs({
  lens,
  onLens,
  values,
  id,
}: {
  lens: Lens;
  onLens: (lens: Lens) => void;
  /** The measurement itself; null when nothing was measured. */
  values: Record<Lens, string | null>;
  /** Prefix of the tab ids, for a panel to point back at. */
  id?: string;
}) {
  const t = useT();
  const own = useId();
  const list = useRef<HTMLDivElement>(null);
  const names: Record<Lens, string> = {
    words: t("O‘qish aniqligi", "Accuracy"),
    rhythm: t("Ravonlik", "Fluency"),
    meaning: t("Tushunish", "Comprehension"),
  };

  function onKeyDown(event: React.KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = LENSES[(LENSES.indexOf(lens) + step + LENSES.length) % LENSES.length];
    onLens(next);
    list.current?.querySelector<HTMLButtonElement>(`[data-lens="${next}"]`)?.focus();
  }

  return (
    <div
      ref={list}
      role="tablist"
      aria-label={t("Nimaga qarash", "What to look at")}
      onKeyDown={onKeyDown}
      className="relative z-10 grid grid-cols-3 items-stretch gap-1 rounded-dock bg-leaf p-1 sm:flex print:hidden"
    >
      {LENSES.map((name) => (
        <button
          key={name}
          type="button"
          role="tab"
          id={`${id ?? own}-${name}`}
          data-lens={name}
          aria-selected={lens === name}
          aria-controls={id ? `${id}-panel` : undefined}
          tabIndex={lens === name ? 0 : -1}
          onClick={() => onLens(name)}
          className={cn(
            "flex min-w-0 cursor-pointer flex-col items-start justify-center rounded-action px-2 py-2 text-left sm:min-w-36 sm:px-4",
            lens === name
              ? "bg-paper text-[#5433bc] shadow-[0_2px_5px_#39266b1c]"
              : "bg-leaf text-ink-soft hover:text-ink",
          )}
        >
          <span className="text-[0.8rem] sm:text-small [overflow-wrap:anywhere]">
            {names[name]}
          </span>
          <span className="text-[1.0625rem] leading-tight font-[650] break-words tabular-nums sm:text-heading">
            {name === "rhythm" && values.rhythm ? (
              // A third of a phone holds the number; the unit is still read out.
              <>
                {values.rhythm.split(" ")[0]}{" "}
                <span className="max-sm:sr-only">
                  {values.rhythm.split(" ").slice(1).join(" ")}
                </span>
              </>
            ) : (
              (values[name] ?? (
                <>
                  <span aria-hidden>–</span>
                  <span className="sr-only">{t("o‘lchanmagan", "not measured")}</span>
                </>
              ))
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
