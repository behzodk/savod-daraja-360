import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClassGroups } from "@/components/savod/ClassGroups";
import { ResultList } from "@/components/savod/ResultList";
import { StudentTable } from "@/components/savod/StudentTable";
import { students } from "@/lib/savod/data";
import { lowestScore, needsSupport } from "@/lib/savod/labels";
import { useSavod } from "@/lib/savod/store";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Sinf holati · Savod360" }] }),
  component: Dashboard,
});

function Dashboard() {
  const results = useSavod((s) => s.results);

  const support = students.filter(needsSupport);
  const priority = [...support].sort((a, b) => lowestScore(a) - lowestScore(b)).slice(0, 5);
  const scored = students.flatMap((s) => (s.scores ? [s.scores.comprehension] : []));
  const average = Math.round(scored.reduce((sum, v) => sum + v, 0) / scored.length);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Assalomu alaykum, Dilnoza opa</h1>
          <p className="mt-2 max-w-[60ch] text-lg text-muted-foreground">
            {students.length} o‘quvchidan{" "}
            <strong className="font-semibold text-foreground">
              {support.length} nafariga yordam kerak
            </strong>
            . Sinfning o‘rtacha tushunish natijasi: {average}.
          </p>
        </div>
        <Button variant="outline" onClick={() => window.print()} className="print:hidden">
          <Printer aria-hidden /> Chop etish
        </Button>
      </div>

      <section className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
          <h2 className="text-xl font-bold">Avval shu o‘quvchilarga e’tibor bering</h2>
          <Link
            to="/students"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary hover:underline print:hidden"
          >
            Barcha o‘quvchilar <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="-mx-4 sm:mx-0">
          <StudentTable students={priority} caption="Eng past natijali o‘quvchilar" />
        </div>
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-[3fr_2fr] lg:gap-8">
        <section>
          <h2 className="mb-4 text-xl font-bold">Kimga qanday yordam kerak</h2>
          <ClassGroups />
        </section>
        <section>
          <h2 className="mb-4 text-xl font-bold">So‘nggi baholashlar</h2>
          <ResultList results={results.slice(0, 5)} showStudent />
        </section>
      </div>
    </>
  );
}
