import type { ReactNode, Ref } from "react";

import { cn } from "@/lib/utils";

/** The bar at the bottom of a step: pens and the one main button. */
export function Dock({
  children,
  className,
  ref,
}: {
  children: ReactNode;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={ref}
      className={cn(
        "sticky bottom-0 z-10 mt-auto flex flex-col gap-3 rounded-t-dock border-t border-rule bg-paper shadow-[0_-5px_18px_#31205109] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        className,
      )}
    >
      {children}
    </div>
  );
}
