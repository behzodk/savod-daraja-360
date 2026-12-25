import type { ReactNode } from "react";
import { levelClass, levelLabel, levelOf } from "@/lib/savod/labels";
import { cn } from "@/lib/utils";

/** One skill: score, level and the evidence behind it. */
export function ScoreCard({
  title,
  score,
  children,
}: {
  title: string;
  score: number;
  children?: ReactNode;
}) {
  const level = levelOf(score);
  return (
    <div className="p-5 sm:p-6">
      <h2 className="font-semibold tracking-normal">{title}</h2>
      <div className="mt-2 flex items-center gap-3">
        <span className="text-4xl font-bold tabular-nums">{score}</span>
        <span className={cn("rounded px-2 py-0.5 text-sm font-medium", levelClass[level])}>
          {levelLabel[level]}
        </span>
      </div>
      {children && <div className="mt-3 space-y-1 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
