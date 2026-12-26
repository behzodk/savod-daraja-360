import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { ReadingSummary } from "@/components/record/ReadingSummary";
import { ActivitySteps } from "@/components/ActivitySteps";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Failure, QueryStates, PAGE } from "@/components/class/States";
import { ListenButton } from "@/components/class/UpNext";
import { useAway } from "@/components/class/away";
import { findingTitle } from "@/components/finding-copy";
import { InsightList } from "@/components/insight/InsightList";
import { PatternCard } from "@/components/insight/PatternCard";
import { INSIGHT_LENS, patternOf, selectInsights } from "@/components/insight/insights";
import { ReadingSheet } from "@/components/passage/ReadingSheet";
import type { Lens } from "@/components/passage/letters";
import { prefersReducedMotion } from "@/components/passage/useFlip";
import { Desk } from "@/components/record/Desk";
import { EditRecord } from "@/components/record/EditRecord";
import { NoteField } from "@/components/record/NoteField";
import { ParentSheet } from "@/components/record/ParentSheet";
import { ParentView } from "@/components/record/ParentView";
import { pickActivity, previousOf, verdict } from "@/components/record/record";
import { WhyBlock } from "@/components/record/WhyBlock";
import { Button } from "@/components/ui/button";
import { SAMPLE_RHYTHM_LABEL } from "@/lib/demo-data";
import { formatDate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { practiceWords } from "@/lib/practice";
import {
  useAssessment,
  useAssessments,
  useDeleteAssessment,
  useLatestAssessments,
  useProfile,
  useSaveAssessment,
  useStudent,
  useStudents,
} from "@/lib/queries";
import { score } from "@/lib/score";
import { useSpace } from "@/lib/space";
import type { Assessment, FocusReason, Student } from "@/lib/types";
import { upNext } from "@/lib/up-next";

export const Route = createFileRoute("/$space/records/$id")({
  validateSearch: (search: Record<string, unknown>): { view?: "parent" } =>
    search.view === "parent" ? { view: "parent" } : {},
  component: RecordRoute,
});

/** A result this new has just come from a listening session. */
const FRESH_MS = 30 * 60 * 1000;

function RecordMissing() {
  const t = useT();
  const space = useSpace();
  return (
    <div className="flex flex-col items-start gap-4">
      <p>
        {t(
          "Bu natija topilmadi. U o‘chirilgan bo‘lishi mumkin.",
          "This result was not found. It may have been deleted.",
        )}
      </p>
      <Button asChild variant="secondary">
        <Link to="/$space" params={{ space }}>
          {t("Sinfga qaytish", "Back to the class")}
        </Link>
      </Button>
    </div>
  );
}

function RecordRoute() {
  const { id } = Route.useParams();
  const assessment = useAssessment(id);
  if (assessment.data) return <Loaded key={id} assessment={assessment.data} />;
  return (
    <main className={PAGE}>
      <QueryStates queries={[assessment]} missing={<RecordMissing />}>
        {() => null}
      </QueryStates>
    </main>
  );
}

function Loaded({ assessment }: { assessment: Assessment }) {
  const student = useStudent(assessment.studentId);
  const history = useAssessments(assessment.studentId);
  if (student.data && history.data) {
    return <Result assessment={assessment} student={student.data} history={history.data} />;
  }
  return (
    <main className={PAGE}>
      <QueryStates queries={[student, history]} missing={<RecordMissing />}>
        {() => null}
      </QueryStates>
    </main>
  );
}

function Result({
  assessment,
  student,
  history,
}: {
  assessment: Assessment;
  student: Student;
  history: Assessment[];
}) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const navigate = useNavigate();
  const { view } = Route.useSearch();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const remove = useDeleteAssessment();
  const save = useSaveAssessment();
  const profile = useProfile();
  const students = useStudents(student.classId);
  const latest = useLatestAssessments(student.classId);
  const { away } = useAway(space, student.classId);
  const sheet = useRef<HTMLDivElement>(null);

  const result = verdict(score(assessment));
  const implausible = result.reason === "time-implausible";

  // The reading writes itself once: on the first look at a result that was just saved.
  const seenKey = `revealed:${assessment.id}`;
  const [fresh] = useState(
    () =>
      !implausible &&
      !!assessment.speech &&
      Date.now() - Date.parse(assessment.assessedAt) < FRESH_MS &&
      !sessionStorage.getItem(seenKey),
  );
  useEffect(() => {
    if (fresh) sessionStorage.setItem(seenKey, "1");
  }, [fresh, seenKey]);

  const [lens, setLens] = useState<Lens>(() => {
    if (assessment.marks.length) return "words";
    if (assessment.answers.some((a) => a !== null)) return "meaning";
    if (fresh) return "words";
    if (result.focus === "fluency") return "rhythm";
    return result.focus === "comprehension" ? "meaning" : "words";
  });
  const [pointed, setPointed] = useState<{ id: string; words: number[] | null } | null>(null);
  const insights = useMemo(
    () => (implausible ? [] : selectInsights(assessment)),
    [assessment, implausible],
  );
  const pattern = implausible ? null : patternOf(assessment);

  if (editing) {
    return (
      <EditRecord assessment={assessment} name={student.name} onClose={() => setEditing(false)} />
    );
  }

  const activity = pickActivity(assessment, history);
  const previous = previousOf(assessment, history);
  const missed = practiceWords(assessment.passage, result.missed);
  const teacher = profile.data?.fullName.trim() ?? "";
  const fromSpeech = assessment.marks.filter(
    (m) => m.fromSpeech && m.word < result.wordsRead,
  ).length;
  const next =
    students.data &&
    latest.data &&
    upNext(students.data, latest.data, new Date(), away).find((e) => e.student.id !== student.id)
      ?.student;
  const speech = implausible ? undefined : assessment.speech;
  const provenance = [
    fromSpeech > 0 &&
      t(
        `${fromSpeech} ta belgi yozuvdan taklif qilingan, siz tasdiqlagansiz.`,
        `${fromSpeech} marks were suggested by the recording and confirmed by you.`,
      ),
    speech &&
      speech.pauses.length > 0 &&
      t("To‘xtashlar yozuvdan o‘lchangan.", "Stops were measured from the recording."),
    speech && space === "demo" && SAMPLE_RHYTHM_LABEL[lang === "uz" ? 0 : 1],
  ].filter(Boolean);

  function scrollToPage() {
    sheet.current?.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  const aside = (insights.length > 0 || pattern) && (
    <div className="flex flex-col gap-4">
      {insights.length > 0 && (
        <section
          aria-labelledby="insights"
          className="rounded-sheet border border-cover-deep bg-paper p-3"
        >
          <h2 id="insights" className="px-1 pb-2 text-small text-ink-soft">
            {t("Bittasini bosing, matnda ko‘rsatiladi.", "Choose one to see it on the page.")}
          </h2>
          <InsightList
            insights={insights}
            active={pointed?.id ?? null}
            onPoint={(words, insight) => {
              setPointed(insight ? { id: insight.id, words } : null);
              if (!insight) return;
              setLens(INSIGHT_LENS[insight.kind]);
              // Nothing to scroll to among the words: bring the page itself.
              if (!words) scrollToPage();
            }}
          />
        </section>
      )}
      {pattern && <PatternCard pattern={pattern} />}
    </div>
  );

  return (
    <main className="pb-12">
      <Desk
        head={
          <>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <Link
                to="/$space/students/$id"
                params={{ space, id: student.id }}
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                ‹ {student.name}
              </Link>
              <p className="text-small">
                {formatDate(assessment.assessedAt, lang, { year: true })},{" "}
                <span lang="uz">{assessment.passage.title}</span>
              </p>
            </div>
            <h1 className="type-title max-w-[28ch]">{findingTitle(result.reason, lang)}</h1>
            <ReadingSummary assessment={assessment} />
            <button
              className="mt-3 cursor-pointer font-semibold text-[#5433bc] underline underline-offset-4"
              onClick={() => setEditing(true)}
            >
              {t("Belgilar, vaqt va javoblarni tahrirlash", "Edit marks, time and answers")}
            </button>
            {!result.focus && (
              <div className="mt-4">
                <Fix
                  reason={result.reason}
                  studentId={student.id}
                  onEdit={() => setEditing(true)}
                />
              </div>
            )}
          </>
        }
        aside={aside || undefined}
      >
        <div
          ref={sheet}
          className="[&_[data-w]]:scroll-mt-28"
          style={{ viewTransitionName: "page" }}
        >
          <ReadingSheet
            observation={assessment}
            lens={lens}
            onLens={(next) => {
              setLens(next);
              setPointed(null);
            }}
            pointAt={pointed?.words ?? null}
            reveal={fresh}
            onFixTime={() => setEditing(true)}
            onEdit={() => setEditing(true)}
          />
        </div>
      </Desk>

      <div className="mx-auto w-full max-w-desk px-4 sm:px-6 lg:px-8">
        {provenance.length > 0 && (
          <p className="mt-3 text-small text-ink-soft">{provenance.join(" ")}</p>
        )}

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-2">
          {activity && (
            <section aria-labelledby="try" className="rounded-field bg-leaf p-4 sm:p-6 lg:order-2">
              <h2 id="try" className="mb-3 text-small text-ink-soft">
                {t("Shu hafta sinab ko‘ring", "Try this week")}
              </h2>
              <ActivitySteps activity={activity} missed={missed} />
            </section>
          )}
          <div className="flex min-w-0 flex-col gap-8 lg:order-1">
            <WhyBlock score={result} assessment={assessment} previous={previous} />
            <NoteField
              key={assessment.id}
              label={t("O‘zingiz uchun izoh", "Your own note")}
              hint={t(
                "Faqat siz ko‘rasiz. Sog‘lig‘i yoki oilasi haqida yozmaslikni maslahat beramiz.",
                "Only you see this. We advise against writing about health or family.",
              )}
              value={assessment.note}
              error={save.error}
              onSave={(note) => save.mutateAsync({ ...assessment, note })}
            />
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-rule pt-6">
          <Button asChild size="large">
            <Link
              to="/$space/records/$id"
              params={{ space, id: assessment.id }}
              search={{ view: "parent" }}
            >
              {t("Ota-onaga ko‘rsatish", "Show a parent")}
            </Link>
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {t("Tahrirlash", "Edit")}
          </Button>
          <Button variant="secondary" onClick={() => setDeleting(true)}>
            {t("O‘chirish", "Delete")}
          </Button>
          {next && (
            <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
              <p className="font-[560]">{t(`Keyingi: ${next.name}`, `Next: ${next.name}`)}</p>
              <ListenButton
                studentId={next.id}
                name={t(`${next.name}ni tinglash`, `Listen to ${next.name}`)}
              >
                {t("Tinglash", "Listen")}
              </ListenButton>
            </div>
          )}
        </div>
      </div>

      {view === "parent" ? (
        <ParentView
          name={student.name}
          teacher={teacher}
          assessment={assessment}
          sample={space === "demo"}
          onClose={() =>
            void navigate({
              to: "/$space/records/$id",
              params: { space, id: assessment.id },
              search: {},
              replace: true,
              resetScroll: false,
              ignoreBlocker: true,
            })
          }
        />
      ) : (
        // Printing the result page prints the parent's sheet, never the teacher's note.
        <ParentSheet name={student.name} teacher={teacher} assessment={assessment} />
      )}

      <ConfirmDialog
        open={deleting}
        onOpenChange={(open) => {
          setDeleting(open);
          if (!open) remove.reset();
        }}
        title={t("Bu natija o‘chirilsinmi?", "Delete this result?")}
        text={t("Buni qaytarib bo‘lmaydi.", "This cannot be undone.")}
        verb={t("O‘chirish", "Delete")}
        busy={remove.isPending}
        busyVerb={t("O‘chirilmoqda…", "Deleting…")}
        error={
          remove.error ? (
            <Failure
              error={remove.error}
              message={t("O‘chirilmadi. Qayta urinib ko‘ring.", "Not deleted. Try again.")}
            />
          ) : null
        }
        onConfirm={() =>
          remove.mutate(assessment.id, {
            onSuccess: () =>
              void navigate({
                to: "/$space/students/$id",
                params: { space, id: student.id },
                replace: true,
                // The result is gone, and an unsaved note with it.
                ignoreBlocker: true,
              }),
          })
        }
      />
    </main>
  );
}

/** With no conclusion, the one thing that would give one. */
function Fix({
  reason,
  studentId,
  onEdit,
}: {
  reason: FocusReason;
  studentId: string;
  onEdit: () => void;
}) {
  const t = useT();
  const space = useSpace();
  if (reason === "no-target") {
    const settings: string = `/${space}/settings`;
    return (
      <Button asChild>
        <Link to={settings}>{t("Sinf maqsadini qo‘yish", "Set the class target")}</Link>
      </Button>
    );
  }
  if (reason === "time-implausible" || reason === "no-time") {
    return <Button onClick={onEdit}>{t("Vaqtni tuzatish", "Correct the time")}</Button>;
  }
  if (reason === "comprehension-skipped" || reason === "comprehension-too-little") {
    return <Button onClick={onEdit}>{t("Savollarni belgilash", "Mark the questions")}</Button>;
  }
  return <ListenButton studentId={studentId}>{t("Qayta tinglash", "Listen again")}</ListenButton>;
}
