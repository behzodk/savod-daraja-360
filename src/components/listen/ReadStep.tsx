import { useEffect, useRef, useState, type ReactNode } from "react";

import { BookCover, CountLabel } from "./BookCover";
import { useCountdown } from "./countdown";
import { Dock } from "./Dock";
import { useMarkHistory } from "./history";
import { LiveRow, QuietNote } from "./LiveRow";
import { RecordingStopped } from "./RecordingStopped";
import { MarkedPassage } from "@/components/MarkedPassage";
import { Notice } from "@/components/Notice";
import { PenBar } from "@/components/PenBar";
import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/format";
import { useT } from "@/lib/i18n";
import type { Recorder } from "@/lib/recorder";
import type { Mark, MarkKind, Passage } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Step 2 from paper: the teacher taps words while the child reads. */
export function ReadStep({
  passage,
  marks,
  seconds,
  running,
  recorder,
  record,
  notices,
  onMarks,
  onStart,
  onPause,
  onResume,
  onFinish,
  onBack,
}: {
  passage: Passage;
  marks: Mark[];
  seconds: number;
  running: boolean;
  recorder: Recorder;
  /** Record the voice from the first start. */
  record: boolean;
  /** What happened to the page since the reading began. */
  notices?: ReactNode;
  onMarks: (marks: Mark[]) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onFinish: () => void;
  onBack: () => void;
}) {
  const t = useT();
  const [pen, setPen] = useState<MarkKind>("misread");
  const [asking, setAsking] = useState(false);
  const started = running || seconds > 0;
  /** Where on the live row each marked word was tapped. */
  const [tapped, setTapped] = useState<Record<number, number>>({});
  const { levels } = recorder;
  function write(next: Mark[]) {
    setTapped((old) => {
      const fresh = next.filter((m) => !marks.some((o) => o.word === m.word));
      const at = levels.length - 1;
      return { ...old, ...Object.fromEntries(fresh.map((m) => [m.word, at])) };
    });
    onMarks(next);
  }
  const { change, undo } = useMarkHistory(marks, write);
  const listening = recorder.state === "recording";

  // Leaving the step while the browser still asks: no microphone, no clock.
  const gone = useRef(false);
  const { stop } = recorder;
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      stop();
    };
  }, [stop]);

  const refused = ["denied", "failed", "unsupported"].includes(recorder.state);
  const { count, counting, begin, cancel } = useCountdown(() => {
    // The microphone is open already, so both start as the cover opens.
    if (record && !refused) void recorder.start();
    onStart();
  });

  async function getReady() {
    if (record) {
      setAsking(true);
      // A refused microphone never stops the timer or the marking.
      await recorder.prepare();
      if (gone.current) return;
      setAsking(false);
    }
    begin();
  }

  // Called off, by the button or by leaving the page: the microphone does not stay open.
  const wasCounting = useRef(false);
  useEffect(() => {
    if (wasCounting.current && count === null) stop();
    wasCounting.current = counting;
  }, [count, counting, stop]);

  return (
    <>
      <div className="flex flex-col gap-4 px-4 sm:px-6">
        {!started && (
          <>
            <p className="max-w-[62ch]">
              {t(
                "Varaqni bolaning oldiga teskari qo‘ying. Uch soniyalik sanoqdan keyin bola varaqni ochib o‘qiydi, siz esa xato o‘qilgan so‘zga tegasiz.",
                "Put the sheet face down in front of the child. After a three-second count they turn it over and read, and you tap each word they misread.",
              )}
            </p>
            <Button variant="text" className="self-start" onClick={onBack}>
              {t("Boshqa matn tanlash", "Choose another text")}
            </Button>
          </>
        )}
        {started && (
          <p className="text-small text-ink-soft">
            {t(
              "Biror xatoni o‘tkazib yuborsangiz, keyin tuzatasiz.",
              "Miss one? You can fix it afterwards.",
            )}
          </p>
        )}
        {notices}
        {started && recorder.state === "stopped" && <RecordingStopped />}
        {refused && (
          <Notice>
            {recorder.state === "denied"
              ? t(
                  "Mikrofonga ruxsat berilmadi. Yozuvsiz davom etyapmiz, belgilash ishlaydi.",
                  "The microphone was not allowed. We are continuing without a recording; marking works.",
                )
              : t(
                  "Mikrofon ishlamadi. Yozuvsiz davom etyapmiz, belgilash ishlaydi.",
                  "The microphone did not work. We are continuing without a recording; marking works.",
                )}
          </Notice>
        )}
        {seconds >= 180 && running && (
          <p role="status" className="text-small">
            {t(
              "Uch daqiqa bo‘ldi. Bola charchagan bo‘lsa, shu yerda to‘xtating.",
              "Three minutes have passed. If the child is tired, stop here.",
            )}
          </p>
        )}
        {started ? (
          <>
            <h1 lang="uz" className="type-heading rounded-dock bg-[#d9efff] px-5 py-4">
              {passage.title}
            </h1>
            <MarkedPassage
              body={passage.body}
              mode="live"
              marks={marks}
              lastWord={null}
              pen={pen}
              onPen={setPen}
              onMarks={change}
            />
          </>
        ) : (
          <div className="flex justify-center rounded-dock bg-[#d9efff] px-4 py-8 sm:py-12">
            <h1 className="sr-only">{passage.title}</h1>
            <CountLabel title={passage.title} count={null} />
          </div>
        )}
      </div>

      <Dock className="sm:px-6">
        {started && (
          <div className="flex items-center gap-3">
            {listening && (
              <>
                <p className="shrink-0 text-small">
                  {running ? t("Yozilyapti", "Recording") : t("Pauza", "Pause")}
                </p>
                <LiveRow
                  levels={levels}
                  taps={marks.flatMap((m) => tapped[m.word] ?? [])}
                  recording={running}
                />
              </>
            )}
            {/* Without a microphone the clock stands where the strokes would. */}
            <p
              role="timer"
              aria-label={t("O‘qish vaqti", "Reading time")}
              className={cn("type-heading tabular-nums", listening ? "shrink-0" : "mx-auto")}
            >
              {formatClock(seconds)}
            </p>
          </div>
        )}
        {listening && running && <QuietNote levels={levels} />}
        <PenBar pen={pen} onPen={setPen} onUndo={undo} disabled={!started}>
          {started && (
            <>
              <Button variant="secondary" size="large" onClick={running ? onPause : onResume}>
                {running ? t("Pauza", "Pause") : t("Davom etish", "Resume")}
              </Button>
              <Button size="large" onClick={onFinish}>
                {t("Tugatdi", "Finished")}
              </Button>
            </>
          )}
        </PenBar>
        {!started && (
          <Button
            size="large"
            className="sm:self-end"
            busy={asking}
            onClick={() => void getReady()}
          >
            {t("Boshlash", "Start")}
          </Button>
        )}
      </Dock>

      {count !== null && (
        <BookCover title={passage.title} count={count} arrives>
          <p>
            {t(
              "Sanoq tugagach, bola varaqni ochadi.",
              "When the count ends, the child turns the sheet over.",
            )}
          </p>
          <Button variant="text" onClick={cancel}>
            {t("Bekor qilish", "Cancel")}
          </Button>
        </BookCover>
      )}
    </>
  );
}
