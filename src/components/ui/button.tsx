import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-action text-center text-body font-[560] transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-[#6142ca] px-4 text-paper shadow-[0_3px_0_#41248e] hover:bg-[#482cae] active:translate-y-px",
        secondary:
          "border border-[#c7c2de] bg-paper px-4 text-ink hover:bg-ink-wash active:bg-ink-wash",
        text: "text-ink underline underline-offset-4 hover:text-ink-hover",
      },
      size: {
        normal: "py-2",
        large: "min-h-14 py-3",
        icon: "size-11 px-0",
      },
    },
    defaultVariants: { variant: "primary", size: "normal" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Disables the button and shows `busyLabel`; the width does not change. */
  busy?: boolean;
  busyLabel?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, busy, busyLabel, disabled, children, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), busy && "disabled:opacity-70", className)}
        ref={ref}
        disabled={disabled || busy}
        aria-busy={busy || undefined}
        {...props}
      >
        {busyLabel === undefined || asChild ? (
          children
        ) : (
          // Both labels take the same cell, so the wider one sets the width.
          <span className="grid justify-items-center">
            <span className={cn("col-start-1 row-start-1", busy && "invisible")}>{children}</span>
            <span className={cn("col-start-1 row-start-1", !busy && "invisible")}>{busyLabel}</span>
          </span>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
