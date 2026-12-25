import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { id: "setup", label: "Tayyorlash" },
  { id: "reading", label: "O‘qish" },
  { id: "retelling", label: "Qayta hikoya" },
  { id: "question", label: "Savol" },
  { id: "result", label: "Natija" },
];

export function AssessmentProgress({ current }: { current: string }) {
  const currentIdx = Math.max(
    0,
    steps.findIndex((s) => s.id === current),
  );
  return (
    <>
      <p className="text-sm font-medium md:hidden">
        {steps[currentIdx].label}{" "}
        <span className="font-normal text-muted-foreground tabular-nums">
          {currentIdx + 1}/{steps.length}
        </span>
      </p>
      <ol aria-label="Baholash bosqichlari" className="hidden items-center gap-5 text-sm md:flex">
        {steps.map((s, i) => (
          <li
            key={s.id}
            aria-current={i === currentIdx ? "step" : undefined}
            className={cn(
              "flex h-16 items-center gap-1.5 border-b-2 border-transparent text-muted-foreground",
              i === currentIdx && "border-primary font-semibold text-foreground",
            )}
          >
            {i < currentIdx && (
              <>
                <Check className="size-4 text-good" aria-hidden />
                <span className="sr-only">Bajarildi: </span>
              </>
            )}
            {s.label}
          </li>
        ))}
      </ol>
    </>
  );
}
