import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** A message next to the thing it concerns. There are no toasts. */
export function Notice({
  kind = "info",
  children,
  action,
  className,
}: {
  kind?: "info" | "error";
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-field px-4 py-3 text-ink",
        kind === "error" ? "bg-pen-wash" : "bg-leaf",
        className,
      )}
    >
      <div className="max-w-[62ch]">{children}</div>
      {action}
    </div>
  );
}
