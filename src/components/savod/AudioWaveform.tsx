import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface Props {
  level: number; // 0..1
  active: boolean;
  bars?: number;
}

export function AudioWaveform({ level, active, bars = 32 }: Props) {
  const historyRef = useRef<number[]>(Array(bars).fill(0));

  useEffect(() => {
    if (!active) historyRef.current = Array(bars).fill(0);
  }, [active, bars]);

  if (active) {
    historyRef.current.shift();
    historyRef.current.push(level);
  }

  return (
    <div className="flex h-12 w-full max-w-xs items-center gap-1" aria-hidden>
      {historyRef.current.map((l, i) => (
        <div
          key={i}
          className={cn("h-full flex-1 rounded-full", active ? "bg-primary" : "bg-border")}
          style={{ transform: `scaleY(${active ? Math.max(0.06, l) : 0.06})` }}
        />
      ))}
    </div>
  );
}
