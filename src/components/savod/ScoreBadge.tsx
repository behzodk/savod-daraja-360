import { levelClass, levelLabel, levelOf } from "@/lib/savod/labels";
import { cn } from "@/lib/utils";

export function ScoreBadge({ value, className }: { value?: number; className?: string }) {
  if (value === undefined) return <span className="text-muted-foreground">—</span>;
  const level = levelOf(value);
  return (
    <span
      title={levelLabel[level]}
      className={cn(
        "inline-block min-w-9 rounded px-1.5 py-0.5 text-center text-sm font-semibold tabular-nums",
        levelClass[level],
        className,
      )}
    >
      {value}
    </span>
  );
}
