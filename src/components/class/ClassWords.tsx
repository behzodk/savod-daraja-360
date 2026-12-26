import type { ClassWord } from "./class-words";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The words the class stumbled on. It stays at the foot of the screen while the wall is in
 * view, so that the pages a word lights up are seen at the moment of the tap.
 */
export function ClassWords({
  words,
  chosen,
  onChoose,
}: {
  words: ClassWord[];
  chosen?: ClassWord;
  onChoose: (key: string | null) => void;
}) {
  const t = useT();
  return (
    <section
      aria-labelledby="class-words"
      data-class-words
      className={cn(
        "bottom-0 z-10 -mx-3 -mb-3 border-t border-cover-deep bg-leaf px-3 pt-2 pb-1 sm:-mx-5 sm:py-2 sm:-mb-5 sm:px-5 lg:flex lg:flex-wrap lg:items-center lg:gap-x-4",
        // On a short screen it would hide the wall before anyone asked for it.
        chosen ? "sticky" : "[@media(min-height:700px)]:sticky",
      )}
      onKeyDown={(e) => e.key === "Escape" && onChoose(null)}
    >
      <h2 id="class-words" className="text-said sm:text-small sm:font-[620]">
        {t("Sinfda bir necha bola qoqilgan so‘zlar", "Words several pupils stumbled on")}
      </h2>
      <div className="-mx-1 flex min-w-0 gap-2 overflow-x-auto px-1 py-1 sm:py-1.5">
        {words.map((word) => {
          const on = word.key === chosen?.key;
          return (
            <button
              key={word.key}
              type="button"
              aria-pressed={on}
              onClick={() => onChoose(on ? null : word.key)}
              className={cn(
                "inline-flex min-h-11 shrink-0 cursor-pointer items-baseline gap-2 self-center rounded-pen border px-3 py-1 sm:px-4",
                on ? "border-ink bg-ink text-paper" : "border-control bg-paper hover:bg-ink-wash",
              )}
            >
              <span lang="uz" className="font-reading text-lead">
                {word.text}
              </span>
              <span className="text-small tabular-nums">
                {word.pupils.length}
                <span className="sr-only">{t(" o‘quvchi", " pupils")}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p role="status" className="text-small empty:hidden lg:w-full">
        {chosen && `“${chosen.text}”: ${chosen.pupils.map((p) => p.name).join(", ")}`}
      </p>
    </section>
  );
}
