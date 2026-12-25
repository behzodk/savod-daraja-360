import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { Check, Minus, Plus, Printer } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ConceptMap } from "@/components/savod/ConceptMap";
import { Notice } from "@/components/savod/Notice";
import { PracticeSteps } from "@/components/savod/PracticeSteps";
import { ReadingLegend, ReadingPassage } from "@/components/savod/ReadingPassage";
import { ScoreCard } from "@/components/savod/ScoreCard";
import { passages, teacher } from "@/lib/savod/data";
import { formatDate, hasConceptAnalysis, needOf } from "@/lib/savod/labels";
import { useSavod } from "@/lib/savod/store";
import type { WordStatus } from "@/lib/savod/types";

const searchSchema = z.object({ id: z.string().optional() });

export const Route = createFileRoute("/assessment/result")({
  validateSearch: (s) => searchSchema.parse(s),
  component: Result,
});

const verdicts = [
  { id: "agree", label: "Tahlilga qo‘shilaman" },
  { id: "partial", label: "Qisman qo‘shilaman" },
  { id: "edit", label: "Tahlilni o‘zgartirish kerak" },
] as const;

function Result() {
  const { id } = Route.useSearch();
  const hydrated = useHydrated();
  const { results, saveResult } = useSavod();
  const result = id ? results.find((r) => r.id === id) : results[0];

  if (!hydrated) return null;

  if (!result) {
    return (
      <div className="m-auto max-w-xl px-4 py-12 text-center">
        <h1 className="text-3xl font-bold">
          {id ? "Bu natija topilmadi" : "Hali baholashlar mavjud emas"}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          {id
            ? "Natijalar faqat baholash o‘tkazilgan qurilmada saqlanadi."
            : "Birinchi o‘quvchini baholab, uning o‘qish profilini ko‘ring."}
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link to="/assessment/setup">
            <Plus aria-hidden /> Baholashni boshlash
          </Link>
        </Button>
      </div>
    );
  }

  const passage = passages.find((p) => p.id === result.passageId) ?? passages[0];
  const countOf = (status: WordStatus) => result.words.filter((w) => w.status === status).length;
  const analysed = hasConceptAnalysis(passage, result);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 print:p-0">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{result.studentName}ning o‘qish profili</h1>
          <p className="mt-2 text-muted-foreground">
            “{result.passageTitle}”, {formatDate(result.date)}, {teacher.classroom}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer aria-hidden /> Chop etish
          </Button>
          <Button asChild variant="outline">
            <Link to="/students/$id" params={{ id: result.studentId }}>
              O‘quvchi sahifasi
            </Link>
          </Button>
          <Button asChild>
            <Link to="/assessment/setup">
              <Plus aria-hidden /> Yangi baholash
            </Link>
          </Button>
        </div>
      </div>

      <Notice className="mt-6">
        Namuna natija: ballar, xulosa va belgilarning bir qismi demo ma’lumotdan olingan. Ular
        bo‘yicha bola haqida qaror qabul qilmang.
      </Notice>

      <section className="mt-8">
        <h2 className="sr-only">Asosiy kuzatuv</h2>
        <p className="max-w-[60ch] text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">
          {result.diagnosis}
        </p>
      </section>

      <div className="mt-8 grid divide-y rounded-lg border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <ScoreCard title="Dekodlash" score={result.scores.decoding}>
          <p>{countOf("omitted")} ta so‘z tashlab ketilgan</p>
          <p>{countOf("substituted")} ta ehtimoliy almashtirish</p>
        </ScoreCard>
        <ScoreCard title="Ravonlik" score={result.scores.fluency}>
          <p>{result.wordsPerMinute} so‘z/min</p>
          <p>{result.pauses.length} ta sezilarli pauza</p>
        </ScoreCard>
        <ScoreCard title="Tushunish" score={result.scores.comprehension}>
          {analysed && (
            <>
              <p>
                {passage.expectedConcepts.length} voqeadan {result.detectedConcepts.length} tasi
                aytildi
              </p>
              <p>
                {passage.expectedRelations.length} bog‘lanishdan {result.detectedRelations.length}{" "}
                tasi aytildi
              </p>
            </>
          )}
        </ScoreCard>
      </div>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">Matn tahlili</h2>
        <p className="mt-1 text-muted-foreground print:hidden">
          Belgilangan so‘zni bossangiz, tafsiloti ochiladi va xatoni tuzatishingiz mumkin.
        </p>
        <div className="mt-4 rounded-lg border bg-card p-5 sm:p-8">
          <ReadingPassage
            words={result.words}
            pauses={result.pauses}
            onMarkCorrect={(word) =>
              saveResult({
                ...result,
                words: result.words.map((w) =>
                  w.id === word.id ? { ...w, status: "correct" as const } : w,
                ),
              })
            }
          />
          <div className="mt-6 border-t pt-4">
            <ReadingLegend pauses={result.pauses.length > 0} />
          </div>
        </div>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="mb-5 text-2xl font-bold">Voqealar zanjiri</h2>
          <ConceptMap passage={passage} analysis={result} />
        </div>
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-bold">Bola nima dedi</h2>
            <h3 className="mt-4 font-semibold">Qayta hikoya</h3>
            <p className="mt-1 font-reading text-lg leading-relaxed">
              {result.retellingTranscript || "Hikoya yozilmagan."}
            </p>
          </div>
          <div>
            <h3 className="font-semibold">{passage.inferenceQuestion}</h3>
            <p className="mt-1 font-reading text-lg leading-relaxed">
              {result.inferenceTranscript || "Javob yozilmagan."}
            </p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {result.inferenceCriteria.map((c) => (
                <li key={c.id} className="flex items-start gap-2">
                  {c.detected ? (
                    <Check className="mt-0.5 size-4 shrink-0 text-good" aria-hidden />
                  ) : (
                    <Minus className="mt-0.5 size-4 shrink-0 text-help" aria-hidden />
                  )}
                  <span>
                    {c.text}
                    {!c.detected && <span className="text-help"> (belgilanmagan)</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-14 grid gap-10 border-t pt-10 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">Keyingi mashq</h2>
          <p className="mt-2 text-lg">{result.recommendation}</p>
          {needOf(result.profile) === "comprehension" && <PracticeSteps />}
        </div>

        <div>
          <fieldset>
            <legend className="text-2xl font-bold tracking-tight">O‘qituvchi tasdig‘i</legend>
            <div className="mt-4 divide-y rounded-lg border bg-card">
              {verdicts.map((v) => (
                <label
                  key={v.id}
                  className="flex min-h-12 cursor-pointer items-center gap-3 px-4 hover:bg-muted has-checked:bg-accent"
                >
                  <input
                    type="radio"
                    name="verdict"
                    className="size-4 shrink-0"
                    checked={result.teacherVerdict === v.id}
                    onChange={() => saveResult({ ...result, teacherVerdict: v.id })}
                  />
                  {v.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Textarea
            aria-label="Izoh"
            placeholder="Izoh (ixtiyoriy)"
            value={result.teacherNote ?? ""}
            onChange={(e) => saveResult({ ...result, teacherNote: e.target.value })}
            className="mt-3 min-h-24 bg-card text-base"
          />
          <p className="mt-2 text-sm text-muted-foreground print:hidden">
            Javobingiz shu qurilmada avtomatik saqlanadi.
          </p>
        </div>
      </section>
    </div>
  );
}
