import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => (
    <textarea
      className={cn(
        "min-h-24 py-2 w-full rounded-field border border-control bg-paper px-3 text-body text-ink placeholder:text-ink-soft disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-2 aria-invalid:border-pen",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Textarea };
