import { Link } from "@tanstack/react-router";
import type { Student } from "@/lib/savod/types";
import { formatDate, needOf, needs, skills } from "@/lib/savod/labels";
import { ScoreBadge } from "./ScoreBadge";

export function StudentTable({ students, caption }: { students: Student[]; caption: string }) {
  return (
    <table className="w-full border-y bg-card text-sm sm:rounded-lg sm:border sm:border-separate sm:border-spacing-0">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="text-left text-muted-foreground [&>th]:px-2 [&>th]:py-3 [&>th]:font-medium [&>th:first-child]:pl-4 sm:[&>th]:px-4">
          <th scope="col">O‘quvchi</th>
          {skills.map((s) => (
            <th key={s.key} scope="col" className="text-center">
              <span className="sm:hidden">{s.short}</span>
              <span className="hidden sm:inline">{s.label}</span>
            </th>
          ))}
          <th scope="col" className="hidden md:table-cell">
            Tavsiya
          </th>
          <th scope="col" className="hidden lg:table-cell">
            Oxirgi baholash
          </th>
        </tr>
      </thead>
      <tbody>
        {students.map((s) => {
          const need = needs[needOf(s.profile)];
          return (
            <tr
              key={s.id}
              className="relative hover:bg-muted [&>td]:border-t [&>td]:px-2 [&>td]:py-3 [&>td:first-child]:pl-4 sm:[&>td]:px-4"
            >
              <td>
                <Link
                  to="/students/$id"
                  params={{ id: s.id }}
                  className="font-medium after:absolute after:inset-0 hover:underline"
                >
                  {s.name}
                </Link>
                <div className="text-muted-foreground">{need.focus}</div>
              </td>
              {skills.map((k) => (
                <td key={k.key} className="text-center">
                  <ScoreBadge value={s.scores?.[k.key]} />
                </td>
              ))}
              <td className="hidden md:table-cell">{need.practice}</td>
              <td className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                {formatDate(s.lastAssessmentDate)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
