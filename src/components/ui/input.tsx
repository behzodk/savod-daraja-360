import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <input
      className={cn(
        "min-h-11 w-full rounded-field border border-control bg-paper px-3 text-body text-ink placeholder:text-ink-soft disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-2 aria-invalid:border-pen",
        className,
      )}
      ref={ref}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export { Input };
