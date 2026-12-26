import { useState } from "react";

import { formatDate, formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";

export interface ChartPoint {
  id: string;
  at: string;
  title: string;
  wcpm: number;
}

const HEIGHT = 130;
const TOP = 22;
const BOTTOM = HEIGHT - 8;

/** Correct words a minute over time, against the class's current target. Two points or more. */
export function ProgressChart({
  points,
  target,
}: {
  /** Oldest first. */
  points: ChartPoint[];
  target: number | null;
}) {
  const t = useT();
  const { lang } = useLang();
  const [picked, setPicked] = useState<string | null>(null);
  const shown = points.slice(-10);
  if (shown.length < 2) return null;

  const max = Math.max(target ?? 0, ...shown.map((p) => p.wcpm), 10) * 1.1;
  const y = (value: number) => BOTTOM - (value / max) * (BOTTOM - TOP);
  // Percentages keep circles and text undistorted at every width, with room for the axis.
  const x = (i: number) => `${8 + (i / (shown.length - 1)) * 86}%`;
  const describe = (p: ChartPoint) =>
    `${formatDate(p.at, lang)}, ${p.title}: ${formatRate(p.wcpm)}`;
  const selected = shown.find((p) => p.id === picked);

  return (
    <figure>
      <svg width="100%" height={HEIGHT} className="block overflow-visible">
        <line x1="0" x2="100%" y1={BOTTOM} y2={BOTTOM} stroke="var(--color-control)" />
        <text x="0" y={BOTTOM - 4} className="fill-ink-soft text-small">
          0
        </text>
        {target !== null && (
          <>
            <line
              x1="0"
              x2="100%"
              y1={y(target)}
              y2={y(target)}
              stroke="var(--color-cover-deep)"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <text
              x="100%"
              y={y(target) - 6}
              textAnchor="end"
              className="fill-cover-deep text-small"
            >
              {t(`maqsad ${target}`, `target ${target}`)}
            </text>
          </>
        )}
        {shown.slice(1).map((p, i) => (
          <line
            key={p.id}
            x1={x(i)}
            x2={x(i + 1)}
            y1={y(shown[i].wcpm)}
            y2={y(p.wcpm)}
            stroke="var(--color-ink)"
            strokeWidth="2"
          />
        ))}
        {shown.map((p, i) => (
          <g
            key={p.id}
            role="button"
            tabIndex={0}
            aria-label={describe(p)}
            aria-pressed={picked === p.id}
            className="cursor-pointer"
            onClick={() => setPicked(p.id)}
            onFocus={() => setPicked(p.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setPicked(p.id);
              }
            }}
          >
            <circle cx={x(i)} cy={y(p.wcpm)} r="22" fill="transparent" />
            <circle cx={x(i)} cy={y(p.wcpm)} r={picked === p.id ? 6 : 4} fill="var(--color-ink)" />
            {/* A white edge keeps the number readable where it crosses a line. */}
            <text
              x={x(i)}
              y={y(p.wcpm) - 10}
              textAnchor="middle"
              stroke="var(--color-paper)"
              strokeWidth="4"
              paintOrder="stroke"
              className="fill-ink text-small tabular-nums"
            >
              {formatRate(p.wcpm)}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="text-small text-ink-soft">
        <p aria-live="polite" className="min-h-6 text-ink">
          {selected && describe(selected)}
        </p>
        <p>
          {t(
            "Matnlar har xil, shuning uchun kichik farqlarga ortiqcha ahamiyat bermang.",
            "The texts differ, so do not read much into small changes.",
          )}
        </p>
      </figcaption>
    </figure>
  );
}
