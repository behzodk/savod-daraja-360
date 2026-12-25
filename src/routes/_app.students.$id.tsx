import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ResultList } from "@/components/savod/ResultList";
import { ScoreCard } from "@/components/savod/ScoreCard";
import { PracticeSteps } from "@/components/savod/PracticeSteps";
import { students } from "@/lib/savod/data";
import { formatDate, needOf, needs, skills } from "@/lib/savod/labels";
import { useSavod } from "@/lib/savod/store";

export const Route = createFileRoute("/_app/students/$id")({
  loader: ({ params }) => {
    const student = students.find((s) => s.id === params.id);
    if (!student) throw notFound();
    return student;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.name ?? "O‘quvchi"} · Savod360` }],
  }),
  component: StudentProfile,
});

function StudentProfile() {
  const student = Route.useLoaderData();
  const { results, notes, setNote, setDraft } = useSavod();
  const need = needOf(student.profile);
  const trend = student.trend ?? [];

  return (
    <>
      <Link
        to="/students"
        className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline print:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden /> O‘quvchilar
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{student.name}</h1>
          <p className="mt-2 text-muted-foreground">
            {student.classroom}, {student.age} yosh. Oxirgi baholash:{" "}
            {formatDate(student.lastAssessmentDate)}
          </p>
        </div>
        <Button asChild variant="outline" className="print:hidden">
          <Link to="/assessment/setup" onClick={() => setDraft({ studentId: student.id })}>
            <Plus aria-hidden /> Shu o‘quvchini baholash
          </Link>
        </Button>
      </div>

      {student.scores ? (
        <div className="mt-8 grid divide-y rounded-lg border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {skills.map((s) => (
            <ScoreCard key={s.key} title={s.label} score={student.scores![s.key]}>
              {trend.length > 1 && <Trend values={trend.map((t) => t[s.key])} />}
            </ScoreCard>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-lg border border-dashed border-input p-6 text-muted-foreground">
          Oxirgi baholashda natija olinmagan. Uch ko‘nikma bo‘yicha natijani ko‘rish uchun
          o‘quvchini qayta baholang.
        </p>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-2 lg:gap-8">
        <section>
          <h2 className="text-xl font-bold">Keyingi qadam: {needs[need].practice}</h2>
          <p className="mt-2 text-muted-foreground">E’tibor markazi: {needs[need].focus}.</p>
          {need === "comprehension" && <PracticeSteps />}
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold">Baholashlar tarixi</h2>
          <ResultList results={results.filter((r) => r.studentId === student.id)} />
        </section>
      </div>

      <section className="mt-12">
        <label htmlFor="note" className="text-xl font-bold tracking-tight">
          O‘qituvchi izohlari
        </label>
        <p id="note-hint" className="mt-1 text-sm text-muted-foreground">
          Yozganingiz shu qurilmada avtomatik saqlanadi.
        </p>
        <Textarea
          id="note"
          aria-describedby="note-hint"
          value={notes[student.id] ?? ""}
          onChange={(e) => setNote(student.id, e.target.value)}
          placeholder="O‘quvchi haqida kuzatuvlaringiz"
          className="mt-3 min-h-28 bg-card text-base"
        />
      </section>
    </>
  );
}

/** Scores of the last assessments, oldest first, on a fixed 0-100 scale. */
function Trend({ values }: { values: number[] }) {
  const x = (i: number) => 8 + (i * 184) / (values.length - 1);
  const y = (v: number) => 58 - v / 2;
  return (
    <figure>
      <svg viewBox="0 0 200 64" className="w-full max-w-60" aria-hidden>
        <line x1="0" x2="200" y1={y(80)} y2={y(80)} stroke="var(--border)" strokeDasharray="4 4" />
        <polyline
          points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
        />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r="4" fill="var(--primary)" />
        ))}
      </svg>
      <figcaption>
        Oxirgi {values.length} baholash:{" "}
        <span className="font-medium text-foreground tabular-nums">{values.join(", ")}</span>
      </figcaption>
    </figure>
  );
}
