import { useBlocker, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { QuestionResults } from "@/components/record/QuestionResults";
import { StoryQuiz } from "./StoryQuiz";
import { quizFor } from "@/lib/quiz";
import { Analysis } from "./Analysis";
import { CheckStep } from "./CheckStep";
import { DeviceRead } from "./DeviceRead";
import { Dock } from "./Dock";
import { ReadStep } from "./ReadStep";
import { RecordingStopped } from "./RecordingStopped";
import { StepLine } from "./StepLine";
import { TextStep } from "./TextStep";
import { UnderstandStep } from "./UnderstandStep";
import { useErrorSearch } from "./useErrorSearch";
import { useWakeLock } from "./useWakeLock";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { LensTabs, type Lens } from "@/components/passage/LensTabs";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import {
  elapsedAt,
  hasObservations,
  needsListening,
  pendingWords,
  sameText,
  toAssessment,
  useDraft,
} from "@/lib/draft";
import { useLang, useT } from "@/lib/i18n";
import { useSaveAssessment } from "@/lib/queries";
import { useRecorder, type Recording } from "@/lib/recorder";
import { useSpace } from "@/lib/space";
import { StoreError } from "@/lib/store";
import { SpellingResult } from "@/components/record/ReadingSummary";
import { verdict } from "@/components/record/record";
import { formatPercent, formatRate, formatNumber } from "@/lib/format";
import { score, tokenize } from "@/lib/score";
import type { Assessment, Class, Draft, Passage, Student } from "@/lib/types";

const RECORD_KEY = "savod:record";

function remembered(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function remember(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Only a convenience.
  }
}

/** One listening session, from choosing the text to the saved result. */
export function Session({
  userId,
  student,
  cls,
  own,
  assessments,
}: {
  userId: string;
  student: Student;
  cls: Class;
  own: Passage[];
  assessments: Assessment[];
}) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const router = useRouter();
  const save = useSaveAssessment();
  const recorder = useRecorder();
  const {
    draft,
    dispatch,
    discard,
    stillOpen,
    closedElsewhere,
    loaded,
    recorded,
    setRecorded,
    interrupted,
    setInterrupted,
  } = useDraft(space, userId, student.id, "device");
  const [record, setRecord] = useState(() => remembered(RECORD_KEY) === "yes");
  // Kept here, so an answer that arrives after the step has changed is not lost.
  const keepSpeech = useCallback(
    (speech: Draft["speech"], proposals: Draft["proposals"], lastWord: number) =>
      dispatch({ type: "speech", speech, proposals, lastWord }),
    [dispatch],
  );
  const search = useErrorSearch(recorder.recording, draft.passage?.body ?? "", keepSpeech);
  const [nextPassage, setNextPassage] = useState<Passage | null>(null);
  const [dialog, setDialog] = useState<"leave" | "confirm" | null>(null);
  const [endMissing, setEndMissing] = useState(false);
  /** The recording the teacher has played to the end. */
  const [heard, setHeard] = useState<Recording | null>(null);
  const [listenFirst, setListenFirst] = useState(false);
  const bypass = useRef(false);

  const running = draft.runningSince !== null;
  const { passage, step, setup } = draft;

  const [view, setView] = useState<"words" | "rhythm">("words");
  const lens: Lens = step === "understand" ? "meaning" : view;
  useEffect(() => {
    if (step === "read") setView("words");
  }, [step]);

  // The display ticks; the draft does not.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [running]);
  const seconds = elapsedAt(draft, now) / 1000;

  // The recording follows the clock.
  const { pause: pauseRecording, resume: resumeRecording } = recorder;
  const pauseRef = useRef(pauseRecording);
  const resumeRef = useRef(resumeRecording);
  pauseRef.current = pauseRecording;
  resumeRef.current = resumeRecording;
  useEffect(() => {
    if (running) resumeRef.current();
    else pauseRef.current();
  }, [running]);

  useEffect(() => {
    if (recorder.state === "recording") setRecorded(true);
  }, [recorder.state, setRecorded]);
  const lost =
    Boolean(loaded?.recorded) && recorded && !recorder.recording && recorder.state !== "recording";

  useWakeLock(step === "read");
  // Braces: some browsers return a promise from scrollTo, which is not a clean-up.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  // Audio is only in memory: leaving or reloading would lose it.
  const inMemory = useRef(false);
  inMemory.current = recorder.recording !== null || recorder.state === "recording";
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      !bypass.current && inMemory.current && current.pathname !== next.pathname,
    enableBeforeUnload: () => !bypass.current && inMemory.current,
    withResolver: true,
  });

  function leave() {
    bypass.current = true;
    if (blocker.status === "blocked") blocker.proceed();
    else router.history.push(`/${space}/students/${student.id}`);
  }

  function askToLeave() {
    if (hasObservations(draft) || inMemory.current) setDialog("leave");
    else leave();
  }

  // Another tab saved or discarded this session: nothing here may be saved over it.
  const { discard: discardRecording } = recorder;
  useEffect(() => {
    if (closedElsewhere) discardRecording();
  }, [closedElsewhere, discardRecording]);

  function applyText(next: Passage) {
    if (!sameText(passage, next)) {
      recorder.discard();
      setRecorded(false);
      setInterrupted(false);
    }
    dispatch({ type: "passage", passage: next, targetWcpm: cls.targetWcpm });
    dispatch({ type: "step", step: "read" });
    setNextPassage(null);
  }

  const resume = useCallback(() => dispatch({ type: "resume", now: Date.now() }), [dispatch]);
  const pause = () => {
    const at = Date.now();
    setNow(at);
    dispatch({ type: "pause", at });
  };

  const open = pendingWords(draft);
  const waiting = search.searching || recorder.state === "recording";
  const unheard =
    recorder.recording !== null && heard !== recorder.recording && needsListening(draft);
  const blocked = waiting || open.length > 0 || save.isPending;
  function selectLens(next: Lens) {
    if (next !== "meaning") setView(next);
    dispatch({ type: "step", step: next === "meaning" ? "understand" : "check" });
  }
  function requestSave() {
    if (blocked) return;
    if (draft.lastWord === null) {
      selectLens("words");
      setEndMissing(true);
      return;
    }
    if (unheard) {
      selectLens("words");
      setListenFirst(true);
      return;
    }
    setDialog("confirm");
  }

  function submit() {
    setDialog(null);
    if (blocked || draft.lastWord === null || !stillOpen()) return;
    save.mutate(toAssessment(draft, lang), {
      onSuccess: (saved) => {
        discard();
        bypass.current = true;
        recorder.discard();
        router.history.push(`/${space}/records/${saved.id}`);
      },
    });
  }

  const signedOut = save.error instanceof StoreError && save.error.code === "unauthenticated";

  const lostNotice = lost && (
    <Notice
      className="mb-3"
      action={
        step === "check" && setup === "device" ? (
          <Button variant="secondary" onClick={() => dispatch({ type: "step", step: "read" })}>
            {t("Qayta yozib olish", "Record again")}
          </Button>
        ) : undefined
      }
    >
      {t(
        "Sahifa yangilangan. Yozuvni qayta eshitib bo‘lmaydi. Belgilar saqlangan.",
        "Replay is unavailable after a refresh. Your marks are still here.",
      )}
    </Notice>
  );

  if (closedElsewhere) {
    return (
      <main className="mx-auto w-full max-w-sheet px-4 py-6 sm:px-6">
        <Notice
          kind="error"
          action={
            <Button variant="secondary" onClick={leave}>
              {t("O‘quvchi sahifasini ochish", "Open the pupil’s page")}
            </Button>
          }
        >
          {t(
            "Bu tinglash boshqa varaqda saqlandi yoki o‘chirildi. Bu yerdagi o‘zgarishlar saqlanmaydi.",
            "This session was saved or removed in another tab. Changes here are not saved.",
          )}
        </Notice>
      </main>
    );
  }

  // The text in the session has been edited since it was chosen.
  const edited = nextPassage !== null && nextPassage.id === passage?.id;

  const quiz = passage ? quizFor(passage) : [];
  const resumeQuiz = quiz.some(
    (_, i) =>
      draft.quizOutcomes?.[i] === "pending" || (!draft.quizOutcomes?.[i] && !draft.answers[i]),
  );
  const answered = draft.answers.filter((a) => a !== null);
  const points = answered.reduce(
    (sum, a) => sum + (a === "full" ? 1 : a === "partial" ? 0.5 : 0),
    0,
  );
  const review =
    passage && (step === "check" || step === "understand")
      ? verdict(score({ ...draft, passage, seconds: Math.floor(seconds * 10) / 10 }))
      : null;
  const measured =
    !waiting &&
    !open.length &&
    draft.speech &&
    review?.wordsRead &&
    Array.from({ length: review.wordsRead }, (_, i) => i).every(
      (i) => draft.speech?.timings[i] || draft.marks.some((m) => m.word === i),
    );
  const speed = measured && review?.wcpm != null ? formatRate(review.wcpm) : null;
  function finishReading() {
    dispatch({ type: "step", step: quiz.length ? "quiz" : "check" });
  }
  const leaveDialog = (
    <ConfirmDialog
      open={dialog === "leave" || blocker.status === "blocked"}
      onOpenChange={(value) => {
        if (value) return;
        setDialog(null);
        blocker.reset?.();
      }}
      title={t("Tinglashni to‘xtatasizmi?", "Leave this session?")}
      text={
        recorder.recording || recorder.state === "recording"
          ? t(
              "Belgilar shu brauzerda saqlanadi, ovoz yozuvi esa yo‘qoladi.",
              "The marks are kept in this browser, but the recording will be lost.",
            )
          : t("Belgilar shu brauzerda saqlanadi.", "The marks are kept in this browser.")
      }
      verb={t("Chiqish", "Leave")}
      cancelLabel={t("Davom etish", "Continue")}
      onConfirm={leave}
    />
  );
  if (step === "quiz" && passage) {
    return (
      <>
        <StoryQuiz
          passage={passage}
          answers={draft.answers}
          outcomes={draft.quizOutcomes}
          onAttempt={(index, right) => dispatch({ type: "quizAttempt", index, right })}
          spelling={draft.spelling}
          onSpell={(value) => dispatch({ type: "spelling", value })}
          onDone={() => selectLens("words")}
        />
        {leaveDialog}
      </>
    );
  }
  const saveAction = (
    <>
      {endMissing && draft.lastWord === null && (
        <p role="alert">{t("Oxirgi o‘qilgan so‘zni belgilang.", "Mark the last word read.")}</p>
      )}
      {listenFirst && unheard && (
        <p role="alert">
          {t(
            "Bu o‘qishni hali hech kim tekshirmagan. Avval yozuvni oxirigacha eshiting.",
            "Nobody has checked this reading yet. Play the recording to the end first.",
          )}
        </p>
      )}
      {save.isError && (
        <Notice kind="error">
          {signedOut
            ? t("Hisobingizga qayta kiring.", "Please log in again.")
            : t("Saqlanmadi. Qayta urinib ko‘ring.", "Could not save. Try again.")}
          {signedOut && (
            <a className="underline" href="/login?next=%2Fapp" target="_blank" rel="noreferrer">
              {t("Kirish", "Log in")}
            </a>
          )}
        </Notice>
      )}
      {space === "demo" && (
        <p className="text-small text-ink-soft">
          {t(
            "Namuna natijasi faqat shu sahifa ochiq turganda saqlanadi.",
            "Demo records last only until reload.",
          )}
        </p>
      )}
      {lens === "meaning" && waiting && (
        <p role="status">{t("O‘qish tekshirilmoqda…", "Checking the reading…")}</p>
      )}
      {lens === "meaning" && !waiting && (open.length > 0 || draft.lastWord === null) ? (
        <Button onClick={() => selectLens("words")}>
          {t("So‘zlarni tekshirish", "Review words")}
        </Button>
      ) : (
        <Button size="large" busy={save.isPending} disabled={blocked} onClick={requestSave}>
          {t("Natijani saqlash", "Save the result")}
        </Button>
      )}
    </>
  );

  return (
    <main
      data-review={!!review}
      className="session-page mx-auto flex min-h-dvh w-full max-w-register flex-col"
    >
      <StepLine name={student.name} step={step} onLeave={askToLeave} />

      <div className="flex flex-1 flex-col gap-6 pt-4">
        {passage && (step === "check" || step === "understand") && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
            <h1 lang="uz" className="type-heading">
              {passage.title}
            </h1>
            <LensTabs
              lens={lens}
              onLens={selectLens}
              values={{
                words: open.length
                  ? t(`${open.length} taklif`, `${open.length} flagged`)
                  : measured && review?.accuracy != null
                    ? formatPercent(review.accuracy)
                    : null,
                rhythm: speed ? t(`${speed} so‘z/min`, `${speed} WCPM`) : null,
                meaning:
                  review?.comprehension != null
                    ? `${formatNumber(review.comprehensionPoints, lang)} / ${review.comprehensionPossible}`
                    : null,
              }}
            />
            {draft.spelling && (
              <SpellingResult
                value={draft.spelling}
                onChange={(value) => dispatch({ type: "spelling", value })}
              />
            )}
            {!waiting &&
              lens === "words" &&
              review &&
              !measured &&
              !open.length &&
              review.wordsRead > 0 && (
                <p className="text-small text-ink-soft w-full">
                  {t(
                    "Tasdiqlaganingizdan so‘ng aniqlik va tezlik hisoblanadi.",
                    "Accuracy and speed are calculated after you confirm the reading.",
                  )}
                </p>
              )}
            {lens === "rhythm" && review && (
              <p className="w-full rounded-dock bg-[#d9efff] p-4">
                {t(
                  `O‘qish vaqti — ${formatNumber(review.time.used, lang)} soniya. `,
                  `Reading time — ${formatNumber(review.time.used, lang)} seconds. `,
                )}
                {speed
                  ? t(
                      `Bir daqiqada ${speed} ta so‘z to‘g‘ri o‘qildi.`,
                      `${speed} correct words per minute.`,
                    )
                  : t(
                      "Tezlik uchun vaqt va so‘zlarni tekshiring.",
                      "Review timing and words to confirm speed.",
                    )}
              </p>
            )}
            {lens !== "meaning" && !quiz.length && (
              <Button variant="secondary" onClick={() => selectLens("meaning")}>
                {t("Tushunishni tekshirish", "Check comprehension")}
              </Button>
            )}
            {lens !== "meaning" && resumeQuiz && (
              <Button variant="secondary" onClick={() => dispatch({ type: "step", step: "quiz" })}>
                {t("Savollarni davom ettirish", "Continue quiz")}
              </Button>
            )}
          </div>
        )}
        {step === "text" || !passage ? (
          <TextStep
            space={space}
            name={student.name}
            grade={cls.grade}
            own={own}
            assessments={assessments}
            chosen={passage}
            setup={setup}
            onSetup={(value: Draft["setup"]) => {
              dispatch({ type: "setup", setup: value });
            }}
            record={record}
            onRecord={(value) => {
              remember(RECORD_KEY, value ? "yes" : "no");
              setRecord(value);
            }}
            onNext={(next) =>
              passage && !sameText(passage, next) && hasObservations(draft)
                ? setNextPassage(next)
                : applyText(next)
            }
          />
        ) : step === "read" && setup === "paper" ? (
          <ReadStep
            passage={passage}
            marks={draft.marks}
            seconds={seconds}
            running={running}
            recorder={recorder}
            record={record}
            notices={
              <>
                {interrupted && !running && (
                  <Notice>
                    {t(
                      "Sahifa yopilgani uchun vaqt to‘xtatildi. Bola qolgan joyidan davom etsin.",
                      "The clock was paused because the page was closed. Let the child continue from the same place.",
                    )}
                  </Notice>
                )}
                {lostNotice}
              </>
            }
            onMarks={(marks) => dispatch({ type: "marks", marks })}
            onStart={() => {
              const at = Date.now();
              setNow(at);
              dispatch({ type: "start", now: at });
            }}
            onPause={pause}
            onResume={() => {
              setNow(Date.now());
              // More reading makes the analysis of the old recording stale.
              if (recorder.recording) recorder.discard();
              search.clear();
              resume();
            }}
            onFinish={() => {
              pause();
              recorder.stop();
              finishReading();
            }}
            onBack={() => dispatch({ type: "step", step: "text" })}
          />
        ) : step === "read" ? (
          <DeviceRead
            passage={passage}
            again={lost && seconds > 0 ? "lost" : hasObservations(draft) ? "replace" : null}
            running={running}
            recorder={recorder}
            onStart={() => dispatch({ type: "restart", now: Date.now() })}
            onResume={resume}
            onPause={pause}
            onDone={finishReading}
            onPaper={() => {
              dispatch({ type: "setup", setup: "paper" });
            }}
            onBack={() => dispatch({ type: "step", step: "text" })}
            onCheck={
              draft.elapsedMs > 0 && !running
                ? () => dispatch({ type: "step", step: "check" })
                : undefined
            }
          />
        ) : step === "check" ? (
          <CheckStep
            waiting={waiting}
            view={view}
            heading="h2"
            passage={passage}
            seconds={seconds}
            speech={draft.speech}
            lastWord={draft.lastWord}
            marks={draft.marks}
            onSeconds={(value) => dispatch({ type: "seconds", seconds: value })}
            onLastWord={(word) => {
              setEndMissing(false);
              dispatch({ type: "lastWord", word });
            }}
            onMarks={(marks) => dispatch({ type: "marks", marks })}
            proposals={open}
            onAnswered={(word) => dispatch({ type: "answered", word })}
            recording={recorder.recording}
            onHeard={() => setHeard(recorder.recording)}
            tools={
              <>
                {lostNotice}
                {recorder.cut && <RecordingStopped />}
                {recorder.state === "failed" && (
                  <Notice>
                    {t("Ovoz yozilmadi. Qayta o‘qing.", "Recording failed. Please read again.")}
                  </Notice>
                )}
                {recorder.recording && (
                  <Analysis
                    space={space}
                    search={search}
                    open={open.length}
                    end={tokenize(passage.body).length - 1}
                    levels={recorder.levels}
                  />
                )}
              </>
            }
            footer={
              <>
                <Button
                  disabled={waiting}
                  variant="text"
                  onClick={() => dispatch({ type: "step", step: "read" })}
                >
                  {t("O‘qishga qaytish", "Back to reading")}
                </Button>
              </>
            }
            action={saveAction}
          />
        ) : (
          <>
            <div className="px-4 sm:px-6">
              {quiz.length > 0 && (
                <>
                  <h2 className="type-title">{t("Matnni tushunish", "Reading comprehension")}</h2>
                  <p className="my-3 text-lead">
                    {t(
                      `${quiz.length} ta savoldan ${answered.length} tasiga javob berildi. Ball: ${points}.`,
                      `Answered ${answered.length} of ${quiz.length} questions. Points earned: ${points}.`,
                    )}
                  </p>
                  <QuestionResults
                    passage={passage}
                    answers={draft.answers}
                    outcomes={draft.quizOutcomes}
                  />
                  {resumeQuiz && (
                    <Button onClick={() => dispatch({ type: "step", step: "quiz" })}>
                      {t("Savollarni davom ettirish", "Continue quiz")}
                    </Button>
                  )}
                </>
              )}
              <details open={!quiz.length} className="mt-4">
                <summary className="cursor-pointer py-3 font-medium">
                  {t(
                    "Qayta hikoyalash va javoblarni tahrirlash",
                    "Retelling and answer corrections",
                  )}
                </summary>
                <UnderstandStep
                  heading="h2"
                  passage={passage}
                  retell={draft.retell}
                  answers={draft.answers}
                  onRetell={(retell) => dispatch({ type: "retell", retell })}
                  onAnswers={(answers) => dispatch({ type: "answers", answers })}
                />
              </details>
            </div>
            <Dock className="sm:items-end sm:px-6">{saveAction}</Dock>
          </>
        )}
      </div>

      {leaveDialog}
      <ConfirmDialog
        open={nextPassage !== null}
        onOpenChange={(value) => {
          if (value) return;
          setNextPassage(null);
          // Keeping the old wording: the marks stay on the words they were made on.
          if (edited) dispatch({ type: "step", step: "read" });
        }}
        title={
          edited
            ? t("Matn o‘zgartirilgan", "The text has been edited")
            : t("Boshqa matnga o‘tasizmi?", "Switch to another text?")
        }
        text={t(
          "Bu matndagi belgilar, vaqt va javoblar o‘chiriladi.",
          "The marks, time and answers for this text will be deleted.",
        )}
        verb={
          edited
            ? t("Yangi matnni olish", "Use the new text")
            : t("Matnni almashtirish", "Switch text")
        }
        cancelLabel={edited ? t("Eskisida qolish", "Keep the old one") : undefined}
        onConfirm={() => nextPassage && applyText(nextPassage)}
      />
      <ConfirmDialog
        open={dialog === "confirm"}
        onOpenChange={(value) => !value && setDialog(null)}
        title={t("O‘qishni tasdiqlaysizmi?", "Confirm the reading?")}
        text={
          draft.lastWord === -1
            ? t("Birorta so‘z o‘qilmadi.", "No words were read.")
            : t(
                `“${passage && tokenize(passage.body)[draft.lastWord ?? 0]?.text}” so‘zigacha xatolarni tekshirdingizmi? Belgilanmagan so‘zlar to‘g‘ri deb hisoblanadi.`,
                `Have you checked every word through “${passage && tokenize(passage.body)[draft.lastWord ?? 0]?.text}”? Unmarked words will count as correct.`,
              )
        }
        verb={t("Tekshirdim, saqlash", "I checked, save")}
        cancelLabel={t("Qayta ko‘rish", "Review")}
        preferCancel
        onConfirm={submit}
      />
    </main>
  );
}
