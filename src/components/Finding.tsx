import { useRef } from "react";

import { findingTitle, findingWhy } from "./finding-copy";
import { useLang } from "@/lib/i18n";
import type { Score } from "@/lib/types";
import { cn } from "@/lib/utils";

/** What to work on, and why. Compact: the sentence alone, as an h2. */
export function Finding({
  score,
  targetWcpm,
  compact,
}: {
  score: Score;
  targetWcpm: number | null;
  compact?: boolean;
}) {
  const { lang } = useLang();
  // Cross-fade when the finding changes, not when it first appears.
  const first = useRef(score.reason);
  const changed = useRef(false);
  if (score.reason !== first.current) changed.current = true;
  const Heading = compact ? "h2" : "h1";
  return (
    <div key={score.reason} className={cn(changed.current && "animate-finding")}>
      <Heading className={compact ? "type-heading" : "type-title"}>
        {findingTitle(score.reason, lang)}
      </Heading>
      {!compact && (
        <>
          <p className="mt-3 max-w-[62ch] text-lead">{findingWhy(score, targetWcpm, lang)}</p>
          <p className="mt-2 max-w-[62ch] text-small text-ink-soft">
            {lang === "uz"
              ? "Bu bitta o‘qish natijasi. Chegaralar o‘zbek sinflarida hali sinovdan o‘tmagan, oxirgi xulosa sizniki."
              : "This is one reading. The thresholds have not yet been validated in Uzbek classrooms; the final judgement is yours."}
          </p>
        </>
      )}
    </div>
  );
}
