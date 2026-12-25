import type { ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

export function Notice({
  tone = "watch",
  children,
  className,
}: {
  tone?: "watch" | "help";
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === "help" ? AlertTriangle : Info;
  return (
    <div
      role={tone === "help" ? "alert" : undefined}
      className={cn(
        "flex items-start gap-3 rounded-lg px-4 py-3 text-left text-sm",
        tone === "help" ? "bg-help-soft text-help" : "bg-watch-soft",
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}
