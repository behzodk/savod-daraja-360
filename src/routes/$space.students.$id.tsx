import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { focusName } from "@/components/class/focus";
import { PAGE, QueryStates, SaveError } from "@/components/class/States";
import { ListenButton } from "@/components/class/UpNext";
import { Notice } from "@/components/Notice";
import { Desk } from "@/components/record/Desk";
import { NoteField } from "@/components/record/NoteField";
import { noFocusReason, pickActivity, ratePoint, verdict } from "@/components/record/record";
import { Compare } from "@/components/student/Compare";
import { defaultPair } from "@/components/student/changes";
import { ProgressChart } from "@/components/student/ProgressChart";
import { PupilMenu } from "@/components/student/PupilMenu";
import { ReadingStrip } from "@/components/student/ReadingStrip";
import { Button } from "@/components/ui/button";
import { useLang, useT } from "@/lib/i18n";
import { useAssessments, useClasses, useSaveStudents, useStudent } from "@/lib/queries";
import { normalizeWord, recurringMissedWords, score } from "@/lib/score";
import { useSpace } from "@/lib/space";
import type { Assessment, Class, Student } from "@/lib/types";

export const Route = createFileRoute("/$space/students/$id")({
  component: StudentRoute,
});

function StudentMissing() {
  const t = useT();
  const space = useSpace();
  return (
    <div className="flex flex-col items-start gap-4">
      <p>
        {t(
          "Bu o‘quvchi topilmadi. U o‘chirilgan bo‘lishi mumkin.",
          "This pupil was not found. They may have been deleted.",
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

function StudentRoute() {
  const { id } = Route.useParams();
  const student = useStudent(id);
  const assessments = useAssessments(id);
  // Archived too: an archived class keeps its pupils' pages.
  const classes = useClasses(true);
  const queries = [student, assessments, classes];
  if (queries.some((q) => q.data === undefined)) {
    return (
      <main className={PAGE}>
        <QueryStates queries={queries} missing={<StudentMissing />}>
          {() => null}
        </QueryStates>
      </main>
    );
  }
  return (
    <Pupil
      key={id}
      student={student.data!}
      assessments={assessments.data!}
      cls={classes.data!.find((c) => c.id === student.data!.classId)}
    />
  );
}

function Pupil({
  student,
  assessments,
  cls,
}: {
  student: Student;
  /** Newest first. */
  assessments: Assessment[];
  cls?: Class;
}) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const save = useSaveStudents();
  const restore = useSaveStudents();
  const [chosen, setChosen] = useState<[string, string] | null>(null);

  const [latest] = assessments;
  // A deleted reading falls back to the default pair.
  const valid = chosen?.every((id) => assessments.some((a) => a.id === id));
  const pair = valid ? chosen : defaultPair(assessments);
  const [earlier, later] = pair?.map((id) => assessments.find((a) => a.id === id)!) ?? [];
  const focus = latest ? verdict(score(latest)).focus : null;
  const activity = latest && pickActivity(latest, assessments);
  const points = [...assessments].reverse().flatMap((a) => {
    const wcpm = ratePoint(a);
    return wcpm === null ? [] : [{ id: a.id, at: a.assessedAt, title: a.passage.title, wcpm }];
  });
  const recurring = recurringMissedWords(assessments).slice(0, 12);
  const words = recurring.length ? recurring : latest ? score(latest).missed.slice(0, 12) : [];
  /** The newest reading in which the word was marked. */
  const lastMissedIn = (word: string) =>
    assessments.find((a) =>
      score(a).missed.some((m) => normalizeWord(m.text) === normalizeWord(word)),
    )!;
  const focusLower = focusName(focus, lang).toLocaleLowerCase("en");

  const head = (
    <>
      <Link
        to="/$space"
        params={{ space }}
        search={{ class: student.classId }}
        className="inline-flex min-h-11 items-center underline underline-offset-4"
      >
        ‹ {cls ? t(`${cls.name} sinf`, `Class ${cls.name}`) : t("Sinf", "Class")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="type-title min-w-0 break-words">{student.name}</h1>
        <div className="flex gap-3">
          {!student.archivedAt && (
            <ListenButton studentId={student.id}>{t("Tinglash", "Listen")}</ListenButton>
          )}
          <PupilMenu student={student} />
        </div>
      </div>

      {student.archivedAt && (
        <Notice
          className="mt-4"
          action={
            <Button
              variant="secondary"
              busy={restore.isPending}
              onClick={() => restore.mutate([{ ...student, archivedAt: null }])}
            >
              {t("Qaytarish", "Bring back")}
            </Button>
          }
        >
          {t("Bu o‘quvchi arxivda.", "This pupil is in the archive.")}
        </Notice>
      )}
      <SaveError error={restore.error} />

      {latest && (
        <div className="mt-2">
          <p className="max-w-[62ch] text-lead">
            {focus
              ? t(`Hozir: ${focusLower}`, `Now: ${focusLower}`)
              : noFocusReason(latest, cls?.targetWcpm ?? null, lang)}
          </p>
          {activity && (
            <Link
              to="/$space/records/$id"
              params={{ space, id: latest.id }}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {activity.title[lang]},{" "}
              {t(`${activity.minutes} daqiqa`, `${activity.minutes} minutes`)}
            </Link>
          )}
          <div className="mt-2">
            <ReadingStrip assessments={assessments} pair={pair} onPair={setChosen} />
          </div>
        </div>
      )}
    </>
  );

  const note = (
    <NoteField
      key={student.id}
      label={t("O‘zingiz uchun izoh", "Your own note")}
      hint={t(
        "Faqat siz ko‘rasiz. Sog‘lig‘i yoki oilasi haqida yozmaslikni maslahat beramiz.",
        "Only you see this. We advise against writing about health or family.",
      )}
      value={student.note}
      error={save.error}
      onSave={(note) => save.mutateAsync([{ ...student, note }])}
    />
  );

  if (!latest) {
    return (
      <main className={PAGE}>
        {head}
        <p className="mt-4">
          {t(`${student.name} hali tinglanmagan.`, `${student.name} has not been heard yet.`)}
        </p>
        <div className="mt-8 max-w-form">{note}</div>
      </main>
    );
  }

  return (
    <main className="pb-12">
      <Desk head={head}>
        <section
          aria-labelledby="compare"
          className="rounded-sheet border border-cover-deep bg-paper p-3 sm:p-6"
        >
          {earlier && later ? (
            <>
              <h2 id="compare" className="type-heading mb-4">
                {t("Ikki o‘qish yonma-yon", "Two readings side by side")}
              </h2>
              <Compare key={`${earlier.id}-${later.id}`} earlier={earlier} later={later} />
            </>
          ) : (
            <h2 id="compare" className="type-heading">
              {t(
                "Ikkinchi tinglashdan keyin shu yerda ikki o‘qishni solishtirasiz.",
                "After the second reading you can compare the two here.",
              )}
            </h2>
          )}
        </section>
      </Desk>

      <div className="mx-auto mt-10 grid w-full max-w-desk items-start gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:px-8">
        <section aria-labelledby="chart" className="min-w-0">
          <h2 id="chart" className="type-heading mb-3">
            {t("Bir daqiqada to‘g‘ri o‘qilgan so‘zlar", "Correct words in a minute")}
          </h2>
          {points.length > 1 ? (
            <ProgressChart points={points} target={cls?.targetWcpm ?? null} />
          ) : (
            <p>
              {t(
                "O‘zgarishni ko‘rish uchun yana bir marta tinglang.",
                "Listen once more to see a change.",
              )}
            </p>
          )}
        </section>
        <div className="flex min-w-0 flex-col gap-8">
          {words.length > 0 && (
            <section aria-labelledby="words">
              <h2 id="words" className="type-heading mb-2">
                {recurring.length
                  ? t("Qayta-qayta qiynagan so‘zlar", "Words missed more than once")
                  : t("Oxirgi safar qiynagan so‘zlar", "Words missed last time")}
              </h2>
              <ul className="font-reading text-lead">
                {words.map((w) => (
                  <li key={"word" in w ? w.word : w.text} className="border-b border-rule">
                    <Link
                      to="/$space/records/$id"
                      params={{ space, id: lastMissedIn(w.text).id }}
                      className="flex min-h-11 items-center justify-between gap-4 hover:bg-ink-wash"
                    >
                      <span lang="uz" className="min-w-0 break-words underline underline-offset-4">
                        {w.text}
                      </span>
                      {"times" in w && (
                        <span className="tabular-nums">
                          {w.times}
                          <span className="sr-only">{t(" marta", " times")}</span>
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {note}
        </div>
      </div>
    </main>
  );
}
