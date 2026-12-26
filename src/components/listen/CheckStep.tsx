import { Volume2 } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Dock } from "./Dock";
import { useMarkHistory } from "./history";
import { Player } from "./Player";
import { Review } from "./Review";
import { placeOf, placesToHear } from "./slices";
import { TimeField } from "./TimeField";
import { PatternCard } from "@/components/insight/PatternCard";
import { patternOf, selectInsights } from "@/components/insight/insights";
import { MarkedPassage } from "@/components/MarkedPassage";
import { acceptProposal, findMark, setMark } from "@/components/marks";
import { Legend } from "@/components/passage/Legend";
import { prefersReducedMotion, useFlip } from "@/components/passage/useFlip";
import { useReplay } from "@/components/passage/useReplay";
import { Notice } from "@/components/Notice";
import { PenBar } from "@/components/PenBar";
import { Button } from "@/components/ui/button";
import { WordStrip } from "@/components/WordStrip";
import { formatNumber } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Recording } from "@/lib/recorder";
import { score, tokenize } from "@/lib/score";
import type { Mark, MarkKind, Observation, Passage, ProposedMark, Speech } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface CheckStepProps {
  passage: Passage;
  seconds: number;
  /** Timings from the recording, when it was checked. */
  speech?: Speech;
  /** Last word reached; -1: not one word was read; null: the teacher has not said yet. */
  lastWord: number | null;
  marks: Mark[];
  onSeconds: (seconds: number) => void;
  onLastWord: (word: number) => void;
  onMarks: (marks: Mark[]) => void;
  /** Unanswered proposals from the recording, in word order. */
  proposals?: ProposedMark[];
  /** The teacher has answered this proposal, either way. */
  onAnswered?: (word: number) => void;
  /** What surrounds the recording: notices and the analysis. */
  tools?: ReactNode;
  /** The voice, while it is still in memory. */
  recording?: Recording | null;
  /** The whole recording has been played. */
  onHeard?: () => void;
  /** Below the passage on a phone, so the text is reached sooner. */
  footer?: ReactNode;
  /** The main button, in the dock. */
  action?: ReactNode;
  waiting?: boolean;
  view?: "words" | "rhythm";
  heading?: "h1" | "h2";
  dockClassName?: string;
}

/** Step 3: how far the child read, and the marks, one word at a time. */
export function CheckStep({
  passage,
  seconds,
  speech,
  lastWord,
  marks,
  onSeconds,
  onLastWord,
  onMarks,
  proposals = [],
  onAnswered,
  tools,
  recording,
  onHeard,
  footer,
  action,
  waiting,
  view,
  heading: Heading = "h1",
  dockClassName,
}: CheckStepProps) {
  const t = useT();
  const { lang } = useLang();
  const words = useMemo(() => tokenize(passage.body), [passage.body]);
  const [pen, setPen] = useState<MarkKind>("misread");
  const [selected, setSelected] = useState<number | null>(null);
  const [showLast, setShowLast] = useState(false);
  /** The teacher has put the walk through the proposals aside. */
  const [closed, setClosed] = useState(false);
  const { change, undo } = useMarkHistory(marks, onMarks);
  const passageBox = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const yes = useRef<HTMLButtonElement>(null);
  const focusYes = useRef(false);

  const stopped = lastWord !== null && lastWord < words.length - 1;
  const finished = lastWord === words.length - 1;
  const picking = showLast;
  const end = lastWord ?? words.length - 1;
  const open = proposals.filter((p) => p.word <= end && !findMark(marks, p.word));
  const observation: Observation = {
    passage,
    seconds,
    lastWord,
    marks,
    retell: null,
    answers: [],
    targetWcpm: null,
    speech,
  };
  const total = score(observation);
  const implausible = lastWord !== null && total.cautions.includes("time-implausible");

  // ---- the walk through the proposals, one at a time
  /** The word the dock is about: the teacher's choice, else the next proposal. */
  const current = picking ? null : (selected ?? (closed ? null : (open[0]?.word ?? null)));
  const proposal = open.find((p) => p.word === current);
  const seen = useRef(new Set<number>());
  open.forEach((p) => seen.current.add(p.word));

  // ---- the habit, shown the moment the second example is confirmed
  const pattern = patternOf(observation);
  const habit =
    pattern && selectInsights(observation).find((insight) => insight.kind === pattern.kind)?.text;
  const [moment, setMoment] = useState(false);
  const known = useRef(pattern !== null);
  const found = pattern !== null;
  useEffect(() => {
    if (found && !known.current) setMoment(true);
    if (!found) setMoment(false);
    known.current = found;
  }, [found]);

  // ---- the rhythm, written once when an analysis arrives
  const [editorLens, setLens] = useState<"words" | "rhythm">("words");
  const lens = view ?? editorLens;
  const [reveal, setReveal] = useState(false);
  const timed = speech !== undefined;
  const had = useRef(timed);
  useLayoutEffect(() => {
    if (timed && !had.current) {
      setLens("words");
      setReveal(true);
    }
    if (!timed) setLens("words");
    had.current = timed;
  }, [timed]);
  useEffect(() => {
    if (!reveal) return;
    const timer = window.setTimeout(() => setReveal(false), 3600);
    return () => window.clearTimeout(timer);
  }, [reveal]);
  useFlip(passageBox, lens);

  // ---- the sound of a place
  const fullPlayer = useRef<HTMLAudioElement>(null);
  const replay = useReplay({
    timings: speech?.timings ?? [],
    pauses: speech?.pauses ?? [],
    audioUrl: recording?.url,
    audio: recording?.blob,
    onParts: () => fullPlayer.current?.pause(),
  });
  const audible = replay.sound && replay.canSlice && speech !== undefined;
  const places = placesToHear(
    speech?.timings ?? [],
    speech?.pauses ?? [],
    open.map((p) => p.word),
  );
  const place = current !== null && speech ? placeOf(speech.timings, current) : null;
  const hear = () => place && replay.playParts([place]);
  // Once, on arriving at a proposal.
  const heard = audible && proposal && !moment ? proposal.word : null;
  useEffect(() => {
    if (heard !== null) hear();
    // Only the arrival counts: the replay changes with every start and stop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heard]);

  useEffect(() => {
    if (!focusYes.current || moment) return;
    focusYes.current = false;
    yes.current?.focus({ preventScroll: true });
  });

  // The dock grows with what it holds: keep the current word above it.
  useEffect(() => {
    const word = passageBox.current?.querySelector(`[data-word="${current}"]`);
    if (!word || !dock.current) return;
    const box = word.getBoundingClientRect();
    const hidden = box.bottom - dock.current.getBoundingClientRect().top + 16;
    // 80px: the step line stays at the top.
    if (hidden > 0) window.scrollBy(0, hidden);
    else if (box.top < 80) window.scrollBy(0, box.top - 80);
  }, [current, marks, moment]);

  function select(word: number | null) {
    if (word !== null && word > end) return;
    setSelected(word);
    setClosed(word === null);
    if (word !== null && audible && speech && !open.some((p) => p.word === word)) {
      const part = placeOf(speech.timings, word);
      if (part) replay.playParts([part]);
    }
    // The pen bar always shows the selected word's mark.
    const kind = word === null ? undefined : findMark(marks, word)?.kind;
    if (kind) setPen(kind);
  }

  function choosePen(kind: MarkKind) {
    setPen(kind);
    if (current !== null && current <= end) {
      change(setMark(marks, current, kind));
      setSelected(current);
    }
  }

  const drawn = (word: number) =>
    passageBox.current?.querySelector<HTMLElement>(`[data-w="${word}"] [data-mark]`);

  function answer(word: number, isError: boolean) {
    const next = open.find((p) => p.word > word) ?? open.find((p) => p.word !== word);
    const done = () => {
      if (isError) {
        const accepted = open.find((p) => p.word === word)!;
        change(acceptProposal(marks, accepted));
      }
      onAnswered?.(word);
      setSelected(next?.word ?? null);
      setClosed(!next);
      focusYes.current = true;
    };
    // The pencil fades, or turns into pen.
    const pencil = drawn(word);
    if (prefersReducedMotion() || !pencil?.animate) return done();
    const fade = pencil.animate([{ opacity: 1 }, { opacity: 0 }], 120);
    fade.onfinish = () => {
      done();
      if (!isError) return;
      requestAnimationFrame(() =>
        drawn(word)?.animate(
          [{ clipPath: "inset(-1em 100% -1em -6px)" }, { clipPath: "inset(-1em -6em -1em -6px)" }],
          180,
        ),
      );
    };
  }

  const [fixing, setFixing] = useState(0);
  const choice = (active: boolean) => (active ? "primary" : "secondary");

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="px-4 sm:px-6">
        {!view && (
          <Heading className={Heading === "h1" ? "type-title" : "type-heading"}>
            {t("Belgilarni tekshiring", "Check the marks")}
          </Heading>
        )}

        <div className="grid gap-4">
          <div
            className={cn(
              "flex flex-wrap items-start gap-4",
              lastWord === null && !waiting ? "order-first rounded-dock bg-leaf p-4" : "order-2",
            )}
          >
            {!waiting && (
              <details open={(lastWord === null && !waiting) || picking}>
                <summary className="cursor-pointer py-2">
                  {lastWord === null
                    ? t("Oxirgi so‘zni belgilang", "Mark the last word")
                    : t(
                        `Oxirgi so‘z — ${words[lastWord]?.text ?? "–"}`,
                        `Last word — ${words[lastWord]?.text ?? "–"}`,
                      )}
                </summary>
                <fieldset>
                  <legend className="mb-2 font-[560]">
                    {t("Bola matnni oxirigacha o‘qidimi?", "Did the child read to the end?")}
                  </legend>
                  <div className="flex gap-2">
                    <Button
                      variant={choice(finished && !showLast)}
                      aria-pressed={finished && !showLast}
                      className="min-w-20"
                      onClick={() => {
                        setShowLast(false);
                        onLastWord(words.length - 1);
                      }}
                    >
                      {t("Ha", "Yes")}
                    </Button>
                    <Button
                      variant={choice(stopped || showLast)}
                      aria-pressed={stopped || showLast}
                      className="min-w-20"
                      onClick={() => {
                        setSelected(null);
                        setShowLast(true);
                      }}
                    >
                      {t("Yo‘q", "No")}
                    </Button>
                  </div>
                  {picking ? (
                    <div className="mt-2" role="status">
                      <p>{t("O‘qigan oxirgi so‘ziga teging.", "Tap the last word they read.")}</p>
                      <Button
                        variant="text"
                        onClick={() => {
                          setShowLast(false);
                          onLastWord(-1);
                        }}
                      >
                        {t("Birorta so‘z ham o‘qiy olmadi", "Could not read a single word")}
                      </Button>
                    </div>
                  ) : (
                    stopped && (
                      <p className="mt-2 flex flex-wrap items-center gap-x-3" role="status">
                        <span>
                          {lastWord! < 0
                            ? t("Birorta so‘z o‘qilmadi", "No words were read")
                            : t(
                                `“${words[lastWord!].text}” so‘zida to‘xtadi`,
                                `Stopped at “${words[lastWord!].text}”`,
                              )}
                        </span>
                        <Button variant="text" onClick={() => setShowLast(true)}>
                          {t("O‘zgartirish", "Change")}
                        </Button>
                      </p>
                    )
                  )}
                </fieldset>
              </details>
            )}
            {implausible && (
              <div role="alert" className="flex flex-col items-start gap-2">
                <Notice kind="error">
                  {t(
                    `${total.wordsRead} ta so‘z ${formatNumber(total.time.used, "uz")} soniyada o‘qilgan bo‘lib chiqyapti. Bunday bo‘lishi mumkin emas. Vaqtni tuzating yoki qaytadan tinglang.`,
                    `This says ${total.wordsRead} words were read in ${formatNumber(total.time.used, "en")} seconds, which is not possible. Correct the time or listen again.`,
                  )}
                </Notice>
                <Button variant="secondary" onClick={() => setFixing((n) => n + 1)}>
                  {t("Vaqtni tuzatish", "Correct the time")}
                </Button>
              </div>
            )}
            <TimeField
              key={fixing}
              defaultOpen={fixing > 0}
              seconds={seconds}
              onSeconds={onSeconds}
            />
          </div>

          <div className="order-1">
            {recording && (
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-dock bg-leaf p-3">
                <Player
                  recording={recording}
                  onPlay={replay.pause}
                  onHeard={onHeard}
                  audioRef={fullPlayer}
                />
                {audible && places.length > 0 && (
                  <Button
                    variant="text"
                    onClick={() => (replay.playing ? replay.pause() : replay.playParts(places))}
                  >
                    <Volume2 aria-hidden />
                    {replay.playing ? t("To‘xtatish", "Stop") : t("Muhim joylar", "Key places")}
                  </Button>
                )}
              </div>
            )}
            {recording && speech && replay.slicesFailed && (
              <p className="text-small" role="status">
                {t(
                  "Bu brauzerda alohida so‘zlarni eshittirib bo‘lmaydi. Yozuvni to‘liq eshitishingiz mumkin.",
                  "Single words cannot be played in this browser. You can still listen to the whole recording.",
                )}
              </p>
            )}
            {tools}
            {!view && speech && (
              <div
                role="group"
                aria-label={t("Matnda nimani ko‘rsatish", "What the text shows")}
                className="mb-3 flex gap-2"
              >
                {(["words", "rhythm"] as const).map((name) => (
                  <Button
                    key={name}
                    variant={choice(lens === name)}
                    aria-pressed={lens === name}
                    onClick={() => {
                      setReveal(false);
                      setLens(name);
                    }}
                  >
                    {name === "words" ? t("So‘zlar", "Words") : t("Ritm", "Rhythm")}
                  </Button>
                ))}
              </div>
            )}
            {view && (
              <p className="mb-3 text-ink-soft">
                {view === "words"
                  ? t(
                      "Takliflarni tekshiring. Belgini qo‘shish yoki o‘zgartirish uchun so‘zga teging.",
                      "Review suggestions. Tap any word to add or change a mark.",
                    )
                  : speech
                    ? t(
                        "Bola qayerda to‘xtadi yoki so‘zni takrorladi?",
                        "Where did the child pause or repeat a word?",
                      )
                    : t("So‘zlar vaqti aniqlanmagan.", "Word timings unavailable.")}
              </p>
            )}
            {view === "words" && (open.length > 0 || total.missed.length > 0) && (
              <div className="mb-3 flex flex-wrap gap-2 max-h-28 overflow-y-auto p-1">
                {[...open, ...total.missed]
                  .sort((a, b) => a.word - b.word)
                  .map((m) => (
                    <button
                      type="button"
                      key={m.word}
                      disabled={!!waiting}
                      onClick={() => select(m.word)}
                      className="cursor-pointer rounded-action bg-pen-wash px-3 py-2 text-small break-all text-pen"
                    >
                      {words[m.word]?.text} →{" "}
                      {m.kind === "skipped"
                        ? t("Tashlab ketdi", "Skipped")
                        : m.said || t("Boshqacha", "Misread")}
                      {open.includes(m) && " ?"}
                    </button>
                  ))}
              </div>
            )}
            <div ref={passageBox} className="relative">
              <MarkedPassage
                body={passage.body}
                mode={picking ? "last" : waiting || (view && speech) ? "view" : "check"}
                onWord={view && speech && !picking ? select : undefined}
                marks={marks}
                lastWord={picking ? null : lastWord}
                pen={pen}
                onPen={choosePen}
                proposed={open}
                selected={current}
                lens={lens}
                speech={implausible ? undefined : speech}
                reveal={reveal}
                onMarks={change}
                onSelect={select}
                onLastWord={(word) => {
                  setShowLast(false);
                  onLastWord(word);
                }}
              />
            </div>
            {!implausible && (
              <div className="mt-4">
                <Legend lens={lens} marks={marks} proposals={open} speech={speech} />
              </div>
            )}
          </div>

          <div className="order-3 flex flex-col items-start gap-3">
            {open.length > 0 && (
              <p role="status" className="text-small">
                {t(
                  `${open.length} ta so‘z tekshirilmagan. Baho hali hisoblanmadi.`,
                  `${open.length} unchecked. Score pending review.`,
                )}
              </p>
            )}
            {pattern && !moment && <Habit pattern={pattern} habit={habit} />}
            {footer}
          </div>
        </div>
      </div>

      <Dock ref={dock} className={cn("max-h-[45dvh] sm:px-6", dockClassName)}>
        {moment && pattern ? (
          // In front of the teacher until they go on.
          <div className="flex min-h-0 animate-finding flex-col gap-2 overflow-y-auto sm:p-1">
            <Habit pattern={pattern} habit={habit} />
            <Button
              className="shrink-0 self-start"
              autoFocus
              onClick={() => {
                focusYes.current = true;
                setMoment(false);
              }}
            >
              {t("Davom etish", "Continue")}
            </Button>
          </div>
        ) : (
          current !== null && (
            <div className="min-h-0 overflow-y-auto p-1">
              {proposal ? (
                <Review
                  key={proposal.word}
                  index={seen.current.size - open.length + 1}
                  total={seen.current.size}
                  text={words[proposal.word].text}
                  proposal={proposal}
                  wait={speech?.pauses.find((p) => p.beforeWord === proposal.word)?.seconds}
                  onEdit={() => {
                    change(
                      setMark(marks, proposal.word, "misread").map((m) =>
                        m.word === proposal.word && proposal.said
                          ? { ...m, said: proposal.said }
                          : m,
                      ),
                    );
                    onAnswered?.(proposal.word);
                    setSelected(proposal.word);
                    setPen("misread");
                  }}
                  onYes={() => answer(proposal.word, true)}
                  onNo={() => answer(proposal.word, false)}
                  onHear={audible && place ? hear : undefined}
                  onClose={() => select(null)}
                  yesRef={yes}
                />
              ) : (
                <>
                  {audible && place && (
                    <Button className="mb-2" onClick={hear}>
                      <Volume2 aria-hidden />
                      {t("Shu joyni qayta eshitish", "Replay this part")}
                    </Button>
                  )}
                  <WordStrip
                    body={passage.body}
                    word={current}
                    marks={marks}
                    onMarks={change}
                    onClose={() => select(null)}
                  />
                </>
              )}
            </div>
          )
        )}
        {current === null && !picking && open.length > 0 && !moment && (
          <Button
            variant="secondary"
            className="shrink-0 self-start"
            onClick={() => {
              setClosed(false);
              focusYes.current = true;
            }}
          >
            {t(`Takliflarni ko‘rib chiqish: ${open.length}`, `Review suggestions: ${open.length}`)}
          </Button>
        )}
        <div
          className={cn(
            "flex shrink-0 flex-col gap-3 lg:flex-row lg:items-center",
            moment && "max-sm:hidden",
          )}
        >
          <div className="min-w-0 flex-1">
            {(!view || (current !== null && !proposal)) && (
              <PenBar pen={pen} onPen={choosePen} onUndo={undo} disabled={picking} />
            )}
          </div>
          {action && !proposal && (
            // On a phone the word strip takes this room until it is closed.
            <div
              className={cn(
                "flex flex-col gap-2 sm:items-end",
                current !== null && "max-sm:hidden",
              )}
            >
              {action}
            </div>
          )}
        </div>
      </Dock>
    </div>
  );
}

/** The habit as words lined up, with the sentence that names it. */
function Habit({
  pattern,
  habit,
}: {
  pattern: NonNullable<ReturnType<typeof patternOf>>;
  habit: [string, string] | null | undefined;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4 lg:flex-col lg:items-start">
      <PatternCard pattern={pattern} />
      {habit && <p className="max-w-[46ch] font-[560] max-sm:text-small">{t(...habit)}</p>}
    </div>
  );
}
