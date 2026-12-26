/** The same page, shrunk: word bars, red errors, yellow waits. It stands for one reading. */
import { layoutThumb, THUMB_LINES as LINES } from "./letters";
import { score } from "@/lib/score";
import type { Observation } from "@/lib/types";

export function PageThumb({
  observation,
  highlight,
  transitionName,
}: {
  observation: Observation | null;
  /** These words stand out and the rest step back. */
  highlight?: number[];
  transitionName?: string;
}) {
  const result = observation ? score(observation) : null;
  const marks = new Map(observation?.marks.map((m) => [m.word, m.kind]));
  const waits = new Set(observation?.speech?.pauses.map((p) => p.beforeWord));
  return (
    <svg
      aria-hidden
      viewBox="0 0 36 48"
      className="block h-auto w-full rounded-sheet border border-cover-deep bg-paper"
      style={transitionName ? { viewTransitionName: transitionName } : undefined}
    >
      {!observation
        ? Array.from({ length: LINES }, (_, i) => (
            <path key={i} d={`M3 ${7.5 + i * 5}H33`} stroke="var(--color-rule)" strokeWidth="0.4" />
          ))
        : layoutThumb(observation.passage.body).map(({ word, x, line, width }) => {
            const left = 3 + x;
            const top = 5 + line * 5;
            const kind = marks.get(word);
            const lit = highlight?.includes(word);
            const error = kind === "misread" || kind === "skipped";
            return (
              <g key={word} opacity={highlight?.length && !lit ? 0.3 : 1}>
                {waits.has(word) && (
                  <rect
                    data-thumb="wait"
                    x={left - 0.6}
                    y={top - 0.9}
                    width={width + 1.2}
                    height="4"
                    rx="0.6"
                    fill="var(--color-marker)"
                  />
                )}
                <rect
                  data-thumb="word"
                  x={left}
                  y={lit ? top - 0.4 : top}
                  width={width}
                  height={lit ? 3 : 2.2}
                  rx="0.5"
                  fill={
                    lit || error
                      ? "var(--color-pen)"
                      : word < result!.wordsRead
                        ? "var(--color-ink)"
                        : "var(--color-rule)"
                  }
                />
                {kind === "skipped" && (
                  <path
                    d={`M${left - 0.5} ${top + 1.4}l${width + 1} -0.6`}
                    stroke="var(--color-paper)"
                    strokeWidth="0.6"
                  />
                )}
              </g>
            );
          })}
    </svg>
  );
}
