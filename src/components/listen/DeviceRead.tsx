import { storyFor } from "@/lib/story";
import { useEffect, useState } from "react";

import { BookCover } from "./BookCover";
import { useCountdown } from "./countdown";
import { Dock } from "./Dock";
import { LiveRow } from "./LiveRow";
import { RecordingStopped } from "./RecordingStopped";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import type { Recorder } from "@/lib/recorder";
import { tokenize } from "@/lib/score";
import type { Passage } from "@/lib/types";

/** Ended reading cannot be double-tapped away. */
const FINISH_AFTER = 5000;

/**
 * Step 2 from this screen: the teacher prepares, the child reads a page with nothing but
 * the text, and hands the device back. Needs a working microphone.
 */
export function DeviceRead({
  passage,
  again,
  running,
  recorder,
  onStart,
  onResume,
  onPause,
  onDone,
  onPaper,
  onBack,
  onCheck,
}: {
  passage: Passage;
  /** Why an earlier reading has to be repeated or will be replaced. */
  again: "lost" | "replace" | null;
  running: boolean;
  recorder: Recorder;
  onStart: () => void;
  onResume: () => void;
  onPause: () => void;
  onDone: () => void;
  onPaper: () => void;
  onBack: () => void;
  /** Set when there is an earlier reading whose marks can be checked. */
  onCheck?: () => void;
}) {
  const t = useT();
  const [page, setPage] = useState<"prepare" | "child" | "reading">("prepare");
  const [canFinish, setCanFinish] = useState(false);
  const [heard, setHeard] = useState(false);
  const [busy, setBusy] = useState(false);
  const { prepare, stop, ready, level, state } = recorder;

  useEffect(() => {
    void prepare();
    // Leaving the step closes the microphone.
    return () => stop();
  }, [prepare, stop]);

  // The child's page has no Resume button: after an interruption the clock carries on.
  useEffect(() => {
    if (page === "reading" && !running) onResume();
  }, [page, running, onResume]);

  useEffect(() => {
    if (level > 0.08) setHeard(true);
  }, [level]);

  useEffect(() => {
    if (page !== "reading") return;
    const timer = window.setTimeout(() => setCanFinish(true), FINISH_AFTER);
    return () => window.clearTimeout(timer);
  }, [page]);

  const refused = state === "denied" || state === "failed" || state === "unsupported";

  function openChildPage() {
    if (again) recorder.discard();
    cancel();
    setCanFinish(false);
    setPage("child");
    void getReady();
  }

  const { count, begin, cancel } = useCountdown(() => void read());

  async function getReady() {
    setBusy(true);
    const open = await prepare();
    setBusy(false);
    if (open) begin();
    else setPage("prepare");
  }

  /** The count is over: record first, then show the text, so that no word is missed. */
  async function read() {
    if (!(await recorder.start())) return setPage("prepare");
    onStart();
    setPage("reading");
  }

  function finish() {
    onPause();
    recorder.stop();
    onDone();
  }

  if (page === "child" || page === "reading") {
    // Over everything: no pupil name, no clock, no way out but the one button.
    // The cover opens only with the text under it.
    const cover = (
      <BookCover title={passage.title} count={page === "child" && count === 0 ? 1 : count}>
        {count === null && (
          <Button
            lang="uz"
            size="large"
            className="min-w-60"
            busy={busy}
            onClick={() => void getReady()}
          >
            Tayyorman
          </Button>
        )}
      </BookCover>
    );
    return (
      <>
        {page === "reading" && (
          <div className="story-sky fixed inset-0 z-40 overflow-y-auto p-3 sm:p-6">
            <div className="reading-paper mx-auto flex min-h-full w-full max-w-sheet flex-col px-5 pt-6 sm:px-9">
              <h1
                lang="uz"
                className="font-reading text-2xl sm:text-3xl font-bold rounded-dock bg-[#d9efff] p-4"
              >
                <span aria-hidden>{storyFor(passage)?.picture ?? "📖"} </span>
                {passage.title}
              </h1>
              <div lang="uz" className="mt-6 flex-1 font-reading text-reading-child">
                {passage.body.split("\n").map((line, i) => (
                  <p key={i} className="mt-4 first:mt-0">
                    {line}
                  </p>
                ))}
              </div>
              {recorder.cut && <RecordingStopped uzbek />}
              <div
                className="sticky bottom-0 flex justify-center rounded-3xl bg-[#fffdfa] px-4 py-5"
                lang="uz"
              >
                <button className="quiz-go min-w-60" disabled={!canFinish} onClick={finish}>
                  O‘qib bo‘ldim
                </button>
              </div>
            </div>
          </div>
        )}
        {cover}
      </>
    );
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-sheet flex-col gap-5 px-4 sm:px-6">
        <div className="class-reading rounded-[22px] p-6 sm:p-8">
          <h1 className="font-reading text-2xl font-bold">
            {t("O‘qishga tayyormisan?", "Ready to read?")}
          </h1>
          <p className="max-w-[62ch]">
            {t(
              "Matnni ovoz chiqarib o‘qi. Keyin hikoya haqida savollarga javob ber.",
              "Read aloud, then answer questions about the story.",
            )}
          </p>
        </div>
        <p className="font-reading text-lg">
          {t(`Matn: ${passage.title}`, `Text: ${passage.title}`)} (
          {t(`${tokenize(passage.body).length} so‘z`, `${tokenize(passage.body).length} words`)})
        </p>
        {again === "lost" && (
          <Notice>
            {t(
              "Sahifa yangilangani uchun ovoz yozuvi yo‘qoldi. Belgilaringiz joyida, lekin bola qaytadan o‘qisa, belgilar va savollarga javoblar o‘chiriladi.",
              "The page was reloaded, so the recording is gone. Your marks are still here, but reading again clears the marks and quiz answers.",
            )}
          </Notice>
        )}
        {again === "replace" && (
          <Notice>
            {t(
              "Bola qaytadan o‘qisa, oldingi vaqt, belgilar va savollarga javoblar o‘chiriladi. Yangi yozuv eskisining o‘rnini oladi.",
              "Reading again clears the earlier time, marks and quiz answers. A new recording replaces the old one.",
            )}
          </Notice>
        )}
        {refused ? (
          <Notice kind="error">
            {t(
              "Bu usul mikrofonsiz ishlamaydi. Brauzer sozlamasidan ruxsat bering yoki bola qog‘ozdan o‘qisin.",
              "This way of listening needs the microphone. Allow it in the browser settings, or let the child read from paper.",
            )}
          </Notice>
        ) : (
          <div className="flex rounded-dock bg-paper p-5 flex-col gap-1">
            <LiveRow levels={recorder.levels} taps={[]} recording={ready} />
            <p role="status">
              {!ready
                ? t("Mikrofonga ruxsat bering.", "Allow the microphone.")
                : heard
                  ? t("Mikrofon eshityapti", "The microphone can hear you")
                  : t(
                      "Ovoz eshitilmayapti. Biror so‘z ayting yoki mikrofonni tekshiring.",
                      "No sound yet. Say something, or check the microphone.",
                    )}
            </p>
          </div>
        )}
        <div className="flex flex-wrap gap-x-6">
          <Button variant="text" onClick={onBack}>
            {t("Boshqa matn tanlash", "Choose another text")}
          </Button>
          {onCheck && (
            <Button variant="text" onClick={onCheck}>
              {t("Qayta o‘qitmasdan tekshirish", "Check without reading again")}
            </Button>
          )}
        </div>
      </div>
      <Dock className="sm:flex-row sm:justify-end sm:px-6">
        {refused && (
          <Button variant="secondary" size="large" onClick={() => void prepare()}>
            {t("Qayta urinish", "Try again")}
          </Button>
        )}
        {refused ? (
          <Button size="large" onClick={onPaper}>
            {t("Qog‘ozdan o‘qiydi", "Use paper instead")}
          </Button>
        ) : (
          <Button size="large" disabled={!ready} onClick={openChildPage}>
            {t("Yozishni boshlash", "Start recording")}
          </Button>
        )}
      </Dock>
    </>
  );
}
