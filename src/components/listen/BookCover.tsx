/**
 * The moment before reading: a closed exercise book. On its label a pen writes over a dotted
 * 3 2 1, one a second, with the five strokes that are a second everywhere in Savod360. Then the
 * cover opens on the text. The text is not in the page before that.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

import { OPEN_MS } from "./countdown";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Written the way they are taught: one line, from the top. Each is 90 wide, on a line at 130. */
const NUMBERS = [
  {
    value: 3,
    d: "M16 32C26 8 76 8 76 38C76 60 56 67 40 67C62 67 84 76 82 100C80 136 26 140 10 112",
  },
  { value: 2, d: "M16 40C20 8 78 6 78 40C78 72 36 100 12 129C32 122 58 134 82 126" },
  { value: 1, d: "M26 50C40 42 52 28 60 12L60 130" },
];
const LEAN = "skewX(-12)";

export function CountLabel({ title, count }: { title: string; count: number | null }) {
  return (
    <div className="w-full max-w-[min(38rem,84svh)] reading-paper px-5 pt-5 pb-4 sm:px-8 sm:pt-7 sm:pb-6">
      <p
        lang="uz"
        className="border-b border-rule pb-2 text-center font-reading text-insight text-balance"
      >
        {title}
      </p>
      <svg aria-hidden viewBox="0 0 350 186" fill="none" className="mt-4 block w-full">
        {/* The slanted ruling of a first-grade copybook. */}
        <g className="stroke-rule" strokeWidth="1">
          <path d="M0 10H350M0 70H350M0 130H350" />
          {Array.from({ length: 13 }, (_, i) => (
            <path key={i} opacity="0.7" d={`M${i * 29 - 8} 130l25.5 -120`} />
          ))}
        </g>
        {NUMBERS.map(({ value, d }, i) => {
          const written = count !== null && count <= value;
          return (
            <g key={value} transform={`translate(${i * 112 + 36} 0)`} strokeLinecap="round">
              <g transform={LEAN} strokeLinejoin="round">
                <path d={d} className="stroke-control" strokeWidth="3.5" strokeDasharray="0 9.5" />
                {written && (
                  <path
                    data-written={value}
                    d={d}
                    pathLength="1"
                    className="stroke-ink"
                    strokeWidth="11"
                    strokeDasharray="1 2"
                    style={{ animation: "pen-trace 680ms var(--ease-pen) backwards" }}
                  />
                )}
              </g>
              {[0, 1, 2, 3, 4].map((n) => {
                const height = n === 4 ? 26 : 18;
                const stroke = `M${n * 13 - 22} 178l${height * 0.268} ${-height}`;
                return (
                  <g key={n}>
                    <path d={stroke} className="stroke-rule" strokeWidth="3" />
                    {written && (
                      <path
                        d={stroke}
                        pathLength="1"
                        className="stroke-ink"
                        strokeWidth="4"
                        strokeDasharray="1 2"
                        style={{
                          animation: `pen-trace 130ms var(--ease-pen) ${n * 200 + 40}ms backwards`,
                        }}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function BookCover({
  title,
  count,
  arrives,
  children,
}: {
  title: string;
  /** null: closed and waiting. 0: open it. */
  count: number | null;
  /** Laid on the page from below, when it was not there before. */
  arrives?: boolean;
  /** What stands under the label while it is closed. */
  children?: ReactNode;
}) {
  const t = useT();
  const open = count === 0;
  const [gone, setGone] = useState(false);
  const cover = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return setGone(false);
    const timer = window.setTimeout(() => setGone(true), OPEN_MS);
    return () => window.clearTimeout(timer);
  }, [open]);

  // The pressed button is under the cover or about to go: keep the keyboard here.
  const counting = count !== null && !open;
  useEffect(() => {
    if (counting) cover.current?.focus({ preventScroll: true });
  }, [counting]);

  if (gone) return null;
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 overflow-hidden [perspective:2200px]",
        open && "pointer-events-none",
      )}
    >
      {open && (
        <div
          className="absolute inset-0 bg-ink/25"
          style={{ animation: `fade-out ${OPEN_MS}ms var(--ease-page) forwards` }}
        />
      )}
      <div
        ref={cover}
        tabIndex={-1}
        data-testid="book-cover"
        className="absolute inset-0 flex origin-left flex-col items-center overflow-y-auto story-sky border-l-[14px] border-[#7252db] px-4 outline-none [backface-visibility:hidden] sm:border-l-[28px] sm:px-8"
        style={{
          animation: open
            ? `cover-open ${OPEN_MS}ms cubic-bezier(0.35, 0.1, 0.25, 1) forwards`
            : arrives
              ? "cover-arrive 320ms var(--ease-page) backwards"
              : undefined,
        }}
      >
        <div className="flex w-full flex-1 flex-col items-center justify-center py-6">
          <img alt="" src="/reading-cat.svg" className="w-48" />
          <CountLabel title={title} count={count} />
        </div>
        {/* A fixed height, so that the label does not move when the button goes. */}
        <div className="flex min-h-32 w-full flex-col items-center gap-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-center">
          {!open && children}
        </div>
        <p role="status" className="sr-only">
          {counting && count}
          {open && t("Boshlandi", "Started")}
        </p>
      </div>
    </div>
  );
}
