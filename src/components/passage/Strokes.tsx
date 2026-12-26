/**
 * The signature mark: one slanted stroke for every fifth of a second, every fifth taller.
 * The pitch and stroke width follow the screen (--pitch, --stroke-w in styles.css).
 */
import { cn } from "@/lib/utils";

export const MAX_STROKES = 40;

/** In path units, one pitch is 5 wide; a stroke leans 15 degrees. */
function path(n: number): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const height = (i + 1) % 5 === 0 ? 16 : 11;
    d += `M${i * 5 + 1} 16l${(height * 0.268).toFixed(2)} ${-height}`;
  }
  return d;
}

export function Strokes({
  count,
  capped,
  writeMs,
  tone = "ink",
}: {
  count: number;
  capped?: boolean;
  /** Written stroke by stroke over this time; `--write-delay` on an ancestor postpones it. */
  writeMs?: number;
  tone?: "ink" | "soft";
}) {
  const n = Math.min(count, MAX_STROKES);
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex items-end gap-1",
        tone === "soft" ? "text-ink-soft" : "text-inherit",
      )}
    >
      <svg
        data-n={n}
        viewBox={`0 0 ${n * 5 + 2} 16`}
        preserveAspectRatio="none"
        fill="none"
        className="block h-(--stroke-h) shrink-0 overflow-visible"
        style={{
          width: `calc(var(--pitch) * ${n} + 2px)`,
          animation: writeMs
            ? `stroke-write ${Math.round(writeMs)}ms steps(${n}) var(--write-delay, 0ms) backwards`
            : undefined,
        }}
      >
        <path
          d={path(n)}
          stroke="currentColor"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ strokeWidth: "var(--stroke-w)" }}
        />
      </svg>
      {(capped || count > MAX_STROKES) && <DoubleSlash />}
    </span>
  );
}

/** "It goes on": the row is cut here and the exact seconds are written. */
export function DoubleSlash() {
  return (
    <svg viewBox="0 0 10 16" className="h-(--stroke-h) w-2.5 shrink-0" fill="none">
      <path d="M1 16 5 2M5 16 9 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
