import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Session } from "@/components/listen/Session";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useAssessments, useClasses, useStudent, useTexts } from "@/lib/queries";
import { userIdOf } from "@/lib/session";
import { useSpace } from "@/lib/space";
import { StoreError } from "@/lib/store";
import { getSupabase } from "@/lib/supabase/browser";

export const Route = createFileRoute("/$space/listen/$studentId")({
  component: Listen,
});

/** Whose drafts these are. `getSession` is local, so this works offline. */
function useUserId(): string | undefined {
  const space = useSpace();
  const [id, setId] = useState(space === "demo" ? "demo" : undefined);
  useEffect(() => {
    if (space === "demo") return;
    let alive = true;
    void getSupabase()
      ?.auth.getSession()
      .then((result) => {
        if (alive) setId(userIdOf(result));
      });
    return () => {
      alive = false;
    };
  }, [space]);
  return id;
}

function Listen() {
  const { studentId } = Route.useParams();
  const space = useSpace();
  const t = useT();
  const userId = useUserId();
  const student = useStudent(studentId);
  const classes = useClasses(true);
  const texts = useTexts();
  const assessments = useAssessments(studentId);
  const queries = [student, classes, texts, assessments];
  const cls = classes.data?.find((c) => c.id === student.data?.classId);

  // Data that has arrived once stays: a failed refetch must not throw away a session.
  if (userId && student.data && cls && texts.data && assessments.data) {
    return (
      <Session
        key={studentId}
        userId={userId}
        student={student.data}
        cls={cls}
        own={texts.data}
        assessments={assessments.data}
      />
    );
  }

  const error = queries.find((q) => q.isError)?.error;
  if (!error) return <Loading />;
  const missing = error instanceof StoreError && error.code === "not-found";
  return (
    <main className="mx-auto w-full max-w-sheet px-4 py-6 sm:px-6">
      <Notice
        kind="error"
        action={
          missing ? (
            <Button variant="secondary" asChild>
              <a href={`/${space}`}>{t("Sinfga qaytish", "Back to the class")}</a>
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => queries.forEach((q) => void q.refetch())}>
              {t("Qayta urinish", "Try again")}
            </Button>
          )
        }
      >
        {missing
          ? t("Bu o‘quvchi topilmadi.", "This pupil was not found.")
          : t(
              "Ma’lumotlarni yuklab bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.",
              "Could not load the data. Check your connection and try again.",
            )}
      </Notice>
    </main>
  );
}

/** Nothing for the first 300 ms, then a line of text. */
function Loading() {
  const t = useT();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setShow(true), 300);
    return () => window.clearTimeout(timer);
  }, []);
  return show ? <p className="px-4 py-6">{t("Yuklanmoqda…", "Loading…")}</p> : null;
}
