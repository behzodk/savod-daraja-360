/**
 * What the microphone hears, one stroke per 0.2 s: tall for loud, a dot for silence, a pen
 * tick where the teacher tapped. It shows sound and never claims to know the words.
 */
import { isQuiet, SHOWN, strokePath } from "./live";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LiveRow({
  levels,
  taps,
  recording,
}: {
  levels: number[];
  /** Positions in `levels` where the teacher tapped a word. */
  taps: number[];
  recording: boolean;
}) {
  const from = Math.max(0, levels.length - SHOWN);
  const shown = levels.slice(from);
  const n = shown.length;
  return (
    <span aria-hidden className="relative block h-7 min-w-0 flex-1 overflow-hidden">
      <svg
        data-testid="live-strokes"
        data-n={n}
        viewBox={`0 0 ${Math.max(1, n) * 5 + 4} 24`}
        preserveAspectRatio="none"
        fill="none"
        className={cn("absolute top-0.5 right-0 h-6", recording ? "text-ink" : "text-ink-soft")}
        style={{ width: `calc(var(--pitch) * ${n + 0.8})` }}
      >
        <path
          d={strokePath(shown)}
          stroke="currentColor"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ strokeWidth: "var(--stroke-w)" }}
        />
        {taps
          .filter((tap) => tap >= from && tap < levels.length)
          .map((tap) => (
            <path
              key={tap}
              data-tap
              d={`M${(tap - from) * 5 + 1} 1l5 6m0-6l-5 6`}
              stroke="var(--color-pen)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          ))}
      </svg>
    </span>
  );
}

/** Said after four seconds of quiet, and gone as soon as there is sound. */
export function QuietNote({ levels }: { levels: number[] }) {
  const t = useT();
  return (
    <p role="status" className="text-small empty:hidden">
      {isQuiet(levels) &&
        t(
          "Ovoz eshitilmayapti. Telefonni bolaga yaqinroq qo‘ying.",
          "No sound. Move the phone closer to the child.",
        )}
    </p>
  );
}

/** The whole recording, still: a row of five strokes is one second. */
export function Recorded({ levels }: { levels: number[] }) {
  const seconds = Array.from({ length: Math.ceil(levels.length / 5) }, (_, i) =>
    levels.slice(i * 5, i * 5 + 5),
  );
  return (
    <div aria-hidden className="flex max-h-24 flex-wrap gap-x-1.5 overflow-hidden text-ink">
      {seconds.map((second, i) => (
        <svg
          key={i}
          viewBox="0 0 29 24"
          preserveAspectRatio="none"
          fill="none"
          className="block h-6"
          style={{ width: "calc(var(--pitch) * 5.8)" }}
        >
          <path
            d={strokePath(second)}
            stroke="currentColor"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            style={{ strokeWidth: "var(--stroke-w)" }}
          />
        </svg>
      ))}
    </div>
  );
}
