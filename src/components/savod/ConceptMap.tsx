import { Check } from "lucide-react";
import { hasConceptAnalysis, type ConceptAnalysis } from "@/lib/savod/labels";
import type { Passage } from "@/lib/savod/types";
import { cn } from "@/lib/utils";

/** The story as a chain: which events the child retold, and which causes went unsaid. */
export function ConceptMap({ passage, analysis }: { passage: Passage; analysis: ConceptAnalysis }) {
  if (!hasConceptAnalysis(passage, analysis)) {
    return (
      <p className="text-sm text-muted-foreground">
        Bu matn uchun voqealar zanjiri hali avtomatik tahlil qilinmaydi. Qayta hikoyani o‘zingiz
        baholang.
      </p>
    );
  }

  return (
    <ol>
      {passage.expectedConcepts.map((c, i) => {
        const told = analysis.detectedConcepts.includes(c.id);
        const next = passage.expectedConcepts[i + 1];
        const relation = passage.expectedRelations.find(
          (r) => r.from === c.id && r.to === next?.id,
        );
        const linked = analysis.detectedRelations.includes(`${c.id}->${next?.id}`);
        return (
          <li key={c.id} className="relative grid grid-cols-[1.5rem_1fr] gap-x-3">
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border-2",
                told ? "border-good bg-good text-white" : "border-dashed border-help bg-card",
              )}
            >
              {told && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
            </span>
            <span className={cn("font-medium", !told && "text-help")}>
              {c.label}
              {!told && <span className="ml-2 text-sm font-normal">aytilmadi</span>}
            </span>
            {next && (
              <>
                <span
                  aria-hidden
                  className={cn(
                    "mx-auto min-h-8 border-l-2",
                    linked ? "border-good" : "border-dashed border-help",
                  )}
                />
                <span className="self-center py-1 text-sm">
                  {relation?.label && (
                    <span className={cn(linked ? "text-muted-foreground" : "marker")}>
                      {relation.label}
                      {!linked && <span className="sr-only"> (bog‘lanish aytilmadi)</span>}
                    </span>
                  )}
                </span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
