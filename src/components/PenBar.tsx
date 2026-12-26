import { Undo2 } from "lucide-react";
import { useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import type { MarkKind } from "@/lib/types";
import { cn } from "@/lib/utils";

const PENS: MarkKind[] = ["misread", "skipped", "self-corrected"];

/**
 * The three pens and Undo. `children` (Pause, Finished) share Undo's row, which on phones
 * sits below the pens.
 */
export function PenBar({
  pen,
  onPen,
  onUndo,
  disabled,
  children,
}: {
  pen: MarkKind;
  onPen: (pen: MarkKind) => void;
  onUndo?: () => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const t = useT();
  const group = useRef<HTMLDivElement>(null);
  const labels: Record<MarkKind, string> = {
    misread: t("Xato o‘qidi", "Misread"),
    skipped: t("Tashlab ketdi", "Skipped"),
    "self-corrected": t("O‘zi tuzatdi", "Self-corrected"),
  };

  function onKeyDown(event: React.KeyboardEvent) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const next = step
      ? PENS[(PENS.indexOf(pen) + step + PENS.length) % PENS.length]
      : PENS[["1", "2", "3"].indexOf(event.key)];
    if (!next) return;
    event.preventDefault();
    onPen(next);
    group.current?.querySelector<HTMLButtonElement>(`[data-pen="${next}"]`)?.focus();
  }

  return (
    <div className="@container flex w-full flex-wrap items-center gap-2 text-ink">
      <div
        ref={group}
        role="radiogroup"
        aria-label={t("Qalam", "Pen")}
        onKeyDown={onKeyDown}
        // On a phone each pen is as wide as its label needs, not a third. With nothing beside
        // Undo it shares their row where there is room.
        className={cn(
          "flex w-full gap-1.5 xs:w-auto xs:gap-2",
          !children && "max-xs:w-auto max-xs:min-w-[18rem] max-xs:flex-1",
        )}
      >
        {PENS.map((kind) => (
          <button
            key={kind}
            type="button"
            role="radio"
            data-pen={kind}
            aria-checked={pen === kind}
            tabIndex={pen === kind ? 0 : -1}
            disabled={disabled}
            onClick={() => onPen(kind)}
            className={cn(
              "flex min-h-[60px] min-w-0 flex-auto cursor-pointer flex-col items-center justify-center gap-1 rounded-pen border px-1 text-center text-small leading-tight disabled:cursor-not-allowed disabled:opacity-50 xs:min-h-12 xs:flex-row xs:gap-1.5 xs:px-3 xs:text-body",
              pen === kind
                ? "border-ink bg-ink text-paper"
                : "border-control bg-paper text-ink hover:bg-ink-wash",
            )}
          >
            <Sample kind={kind} selected={pen === kind} />
            {labels[kind]}
          </button>
        ))}
      </div>
      {onUndo && (
        <Button
          variant="secondary"
          size="icon"
          // The word "Undo" only where it does not push the button to its own line.
          className="@[45rem]:w-auto @[45rem]:px-4"
          onClick={onUndo}
          disabled={disabled}
          aria-label={t("Bekor qilish", "Undo")}
        >
          <Undo2 aria-hidden />
          <span aria-hidden className="hidden @[45rem]:inline">
            {t("Bekor qilish", "Undo")}
          </span>
        </Button>
      )}
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </div>
  );
}

/** The pen's mark drawn over a short stroke that stands for a word. */
function Sample({ kind, selected }: { kind: MarkKind; selected: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 32 18" className="h-[18px] w-8 shrink-0" fill="none">
      <path
        d="M3 10c2-4 4-4 5-1s3 3 5-1 4-3 5 0 3 2 5-2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d={
          kind === "misread"
            ? "M2 16 26 14.5"
            : kind === "skipped"
              ? "M1 10 27 8"
              : "M30 1V5C30 8 26 8 26 5"
        }
        className={selected ? "stroke-current" : "stroke-pen"}
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
