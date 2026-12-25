import { Link } from "@tanstack/react-router";
import type { AssessmentResult } from "@/lib/savod/types";
import { formatDate, skills } from "@/lib/savod/labels";
import { ScoreBadge } from "./ScoreBadge";

export function ResultList({
  results,
  showStudent,
}: {
  results: AssessmentResult[];
  showStudent?: boolean;
}) {
  if (results.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-input p-5 text-sm text-muted-foreground">
        Bu qurilmada hali baholash o‘tkazilmagan. Baholash tugagach, natija shu yerda chiqadi va uni
        istalgan payt qayta ochish mumkin.
      </div>
    );
  }
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {results.map((r) => (
        <li key={r.id}>
          <Link
            to="/assessment/result"
            search={{ id: r.id }}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-muted"
          >
            <span>
              <span className="block font-medium">
                {showStudent ? r.studentName : r.passageTitle}
              </span>
              <span className="text-sm text-muted-foreground">
                {showStudent && `${r.passageTitle}, `}
                {formatDate(r.date)}
              </span>
            </span>
            <span className="flex gap-1.5">
              {skills.map((s) => (
                <span key={s.key}>
                  <span className="sr-only">{s.label}: </span>
                  <ScoreBadge value={r.scores[s.key]} />
                </span>
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
