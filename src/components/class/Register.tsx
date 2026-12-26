import { Link, useNavigate } from "@tanstack/react-router";

import { focusName } from "./focus";
import { ratePoint } from "@/components/record/record";
import { formatDate, formatPercent, formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { useSpace } from "@/lib/space";
import type { Assessment, Score, Student } from "@/lib/types";

export interface RegisterRow {
  student: Student;
  result?: { assessment: Assessment; score: Score };
}

const rateText = (assessment: Assessment) => {
  const rate = ratePoint(assessment);
  return rate === null ? null : formatRate(rate);
};

/** The class register: lines on a phone, a table from 768px. Register order, never a ranking. */
export function Register({ rows, dayOne }: { rows: RegisterRow[]; dayOne: boolean }) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const navigate = useNavigate();
  const open = (id: string) => void navigate({ to: "/$space/students/$id", params: { space, id } });
  const notHeard = t("Tinglanmagan", "Not heard");

  const measure = (value: string | null) =>
    value ?? (
      <>
        <span aria-hidden>–</span>
        <span className="sr-only">{t("o‘lchanmagan", "not measured")}</span>
      </>
    );

  return (
    <>
      <ol className="border-t border-rule md:hidden">
        {rows.map(({ student, result }) => (
          <li key={student.id} className="border-b border-rule">
            <Link
              to="/$space/students/$id"
              params={{ space, id: student.id }}
              className="grid min-h-11 grid-cols-[2rem_1fr] items-baseline py-2 active:bg-ink-wash"
            >
              <span className="text-small text-ink-soft tabular-nums">{student.position}</span>
              <span className="break-words">
                <span className="font-[560]">{student.name}</span>
                {!dayOne && (
                  <span className="block text-small text-ink-soft">
                    {result
                      ? `${focusName(result.score.focus, lang)}, ${formatDate(result.assessment.assessedAt, lang, { short: true })}`
                      : notHeard}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <table className="hidden w-full border-collapse text-left md:table">
        <thead className="text-small text-ink-soft">
          <tr className="border-b border-rule align-bottom">
            <th scope="col" className="w-10 py-2 pr-2 font-[450]">
              №
            </th>
            <th scope="col" className="py-2 pr-3 font-[450]">
              {t("Ism", "Name")}
            </th>
            {!dayOne && (
              <>
                <th scope="col" className="py-2 pr-3 text-right font-[450]">
                  {t("Aniqlik", "Accuracy")}
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-[450]">
                  {t("To‘g‘ri so‘z/daq.", "Correct words/min")}
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-[450]">
                  {t("Tushunish", "Understanding")}
                </th>
                <th scope="col" className="py-2 pr-3 font-[450]">
                  {t("Nima ustida ishlash", "Work on")}
                </th>
                <th scope="col" className="py-2 font-[450]">
                  {t("Oxirgi marta", "Last heard")}
                </th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ student, result }) => (
            <tr
              key={student.id}
              onClick={(e) => {
                // The name is a link already.
                if (!(e.target as Element).closest("a")) open(student.id);
              }}
              className="h-11 cursor-pointer border-b border-rule hover:bg-ink-wash"
            >
              <td className="pr-2 text-small text-ink-soft tabular-nums">{student.position}</td>
              <th scope="row" className="pr-3 font-[560] break-words">
                <Link
                  to="/$space/students/$id"
                  params={{ space, id: student.id }}
                  className="inline-flex min-h-11 items-center"
                >
                  {student.name}
                </Link>
              </th>
              {!dayOne &&
                (result ? (
                  <>
                    <td className="pr-3 text-right tabular-nums">
                      {measure(
                        result.score.accuracy === null
                          ? null
                          : formatPercent(result.score.accuracy),
                      )}
                    </td>
                    <td className="pr-3 text-right tabular-nums">
                      {measure(rateText(result.assessment))}
                    </td>
                    <td className="pr-4 text-right tabular-nums">
                      {measure(
                        result.score.comprehension === null
                          ? null
                          : formatPercent(result.score.comprehension),
                      )}
                    </td>
                    <td className="py-1 pr-3 text-small">{focusName(result.score.focus, lang)}</td>
                    <td className="text-small whitespace-nowrap">
                      {formatDate(result.assessment.assessedAt, lang, { short: true })}
                    </td>
                  </>
                ) : (
                  <td colSpan={5} className="text-small text-ink-soft">
                    {notHeard}
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
