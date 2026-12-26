/**
 * The page that remembers how it was read: one passage, three questions, a replay, and
 * everything known about each word. `plain` is the page a parent is shown.
 */
import { Pause, Play } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { AveragePace } from "./AveragePace";
import { LensTabs } from "./LensTabs";
import { Legend } from "./Legend";
import { sentenceOf, type Lens } from "./letters";
import { paint } from "./paint";
import { RhythmBar } from "./RhythmBar";
import { prefersReducedMotion, useFlip } from "./useFlip";
import { evenTimings, keyPlaces, useReplay, type ReplayState } from "./useReplay";
import { WordNote } from "./WordNote";
import { MarkedPassage } from "@/components/MarkedPassage";
import { QuestionResults } from "@/components/record/QuestionResults";
import { Button } from "@/components/ui/button";
import { eventSentences } from "@/lib/event-sentences";
import { formatNumber, formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { readSpeech, score, speakingSpan, tokenize } from "@/lib/score";
import type { Observation, ProposedMark } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface ReadingSheetProps {
  observation: Observation;
  proposals?: ProposedMark[];
  audioUrl?: string;
  lens?: Lens;
  onLens?: (lens: Lens) => void;
  /** Write the strokes once, on arrival. */
  reveal?: boolean;
  pointAt?: number[] | null;
  plain?: boolean;
  label?: ReactNode;
  size?: "normal" | "hero";
  /** Shows "Correct the time" when the time cannot be trusted. */
  onFixTime?: () => void;
  /** Shows "Edit" when no retelling was asked for. */
  onEdit?: () => void;
}

export function ReadingSheet({
  observation,
  proposals,
  audioUrl,
  lens: chosen,
  onLens,
  reveal,
  pointAt = null,
  plain,
  label,
  size = "normal",
  onFixTime,
  onEdit,
}: ReadingSheetProps) {
  const uiT = useT();
  const { lang } = useLang();
  // A parent is always spoken to in Uzbek.
  const t = plain ? (uz: string) => uz : uiT;
  const id = useId();
  const sheet = useRef<HTMLDivElement>(null);
  const passageBox = useRef<HTMLDivElement>(null);

  const { passage, lastWord, marks } = observation;
  const tokens = useMemo(() => tokenize(passage.body), [passage.body]);
  const result = score(observation);
  const pending = proposals?.filter((p) => !marks.some((m) => m.word === p.word)).length ?? 0;
  const rate = formatRate(result.wcpm ?? 0);
  const implausible = result.cautions.includes("time-implausible");
  const speech =
    implausible || !observation.speech
      ? undefined
      : readSpeech(observation.speech, result.wordsRead);
  const span = speech ? speakingSpan(speech.timings, speech.restartedFrom) : null;
  const timed = span !== null;
  const average =
    !speech && !implausible && !plain && result.time.used > 0 && result.wordsRead > 0
      ? { seconds: result.time.used, words: result.wordsRead }
      : undefined;
  const replay = useReplay({
    timings: speech?.timings ?? [],
    pauses: speech?.pauses ?? [],
    audioUrl: timed ? audioUrl : undefined,
    even: average,
  });
  const clock = useMemo(
    () => (average ? evenTimings(average.seconds, average.words) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [average?.seconds, average?.words],
  );

  const [own, setOwn] = useState<Lens>(
    result.focus === "fluency" ? "rhythm" : result.focus === "comprehension" ? "meaning" : "words",
  );
  const lens = plain ? (speech ? "rhythm" : "words") : (chosen ?? own);
  const setLens = (next: Lens) => {
    setOpen(null);
    setEvent(null);
    setOwn(next);
    onLens?.(next);
  };

  // The reveal is the one automatic motion: once, on the lens it was opened in.
  const [revealing, setRevealing] = useState(reveal);
  const firstLens = useRef(lens);
  useEffect(() => {
    if (!revealing) return;
    if (lens !== firstLens.current) return setRevealing(false);
    const timer = window.setTimeout(() => setRevealing(false), 3600);
    return () => window.clearTimeout(timer);
  }, [revealing, lens]);

  // Meaning: which sentences carry what was told.
  const sentences = useMemo(() => sentenceOf(tokens), [tokens]);
  const map = eventSentences(passage);
  const sentencesWhere = (told: boolean) =>
    observation.retell && map
      ? map.flatMap((own, i) => (!!observation.retell![i] === told ? own : []))
      : [];
  const [event, setEvent] = useState<number | null>(null);
  const eventWords =
    lens === "meaning" && event !== null && map
      ? tokens.flatMap((_, i) => (map[event]?.includes(sentences[i]) ? [i] : []))
      : null;
  const pointed = eventWords ?? pointAt;

  const [open, setOpen] = useState<number | null>(null);
  const [at, setAt] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const wordElement = (i: number) =>
    passageBox.current?.querySelector<HTMLElement>(`[data-w="${i}"]`);

  useLayoutEffect(() => {
    const word = open === null ? null : wordElement(open);
    const page = sheet.current;
    if (!word || !page) return;
    const box = word.getBoundingClientRect();
    const frame = page.getBoundingClientRect();
    if (window.matchMedia("(max-width: 639px)").matches) {
      // The bottom sheet takes at most 40%: the word stays above it.
      const hidden = box.bottom - window.innerHeight * 0.55;
      if (hidden > 0) window.scrollBy({ top: hidden });
    }
    setAt({
      top: box.bottom - frame.top + 8,
      left: Math.max(0, Math.min(box.left - frame.left, frame.width - 320)),
    });
  }, [open, lens]);

  function close() {
    const word = open;
    setOpen(null);
    if (word !== null) wordElement(word)?.querySelector("button")?.focus();
  }

  const pointedFirst = pointed?.[0];
  useEffect(() => {
    if (pointedFirst === undefined) return;
    wordElement(pointedFirst)?.scrollIntoView({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [pointedFirst]);

  // The replay: paint every frame by hand, and follow the line until the reader scrolls.
  // A replay writes the strokes itself; the reveal would draw over it.
  useEffect(() => {
    if (replay.playing) setRevealing(false);
  }, [replay.playing]);

  const moment = useRef<ReplayState>({ time: 0, playing: false, active: false });
  const scrolled = useRef(false);
  const current = useRef<Element | null>(null);
  const { subscribe } = replay;
  useEffect(
    () =>
      subscribe((state) => {
        moment.current = state;
        const root = passageBox.current;
        if (!root) return;
        paint(root, state, prefersReducedMotion());
        const word = state.playing ? root.querySelector("[data-w][data-now=now]") : null;
        if (!word || word === current.current) return;
        current.current = word;
        const { top, bottom } = word.getBoundingClientRect();
        if (!scrolled.current && (top < 0 || bottom > window.innerHeight)) {
          word.scrollIntoView({
            block: "center",
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
        }
      }),
    [subscribe],
  );
  // What a render drew anew (another lens) gets the same moment at once.
  useLayoutEffect(() => {
    if (passageBox.current) paint(passageBox.current, moment.current, prefersReducedMotion());
  });

  useEffect(() => {
    if (!replay.playing) return;
    scrolled.current = false;
    const stop = () => (scrolled.current = true);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
    };
  }, [replay.playing]);

  // Pressing play in the words lens moves to rhythm, once.
  const moved = useRef(false);
  useEffect(() => {
    if (!replay.playing || replay.parts || !speech || moved.current) return;
    moved.current = true;
    if (lens === "words") setLens("rhythm");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay.playing, replay.parts]);

  useFlip(passageBox, lens);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key.toLowerCase() !== "p" || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!speech && !average) return;
    e.preventDefault();
    if (replay.playing) replay.pause();
    else replay.play();
  }

  const values: Record<Lens, string | null> = {
    words: pending
      ? t(`${pending} ta taklif`, `${pending} flagged`)
      : implausible || result.accuracy === null
        ? null
        : `${result.correct} / ${result.wordsRead}`,
    rhythm: pending || result.wcpm === null ? null : t(`${rate} so‘z/daq.`, `${rate} words/min`),
    meaning:
      result.comprehensionPossible === 0
        ? null
        : `${formatNumber(result.comprehensionPoints, lang)} / ${result.comprehensionPossible}`,
  };
  const questions: Record<Lens, string> = {
    words: t("Qaysi so‘zlar boshqacha o‘qildi?", "Which words were read differently?"),
    rhythm: t(
      "Qayerda tez, qayerda to‘xtab o‘qidi?",
      "Where did the reading flow, and where did it stop?",
    ),
    meaning: observation.answers.some(Boolean)
      ? t(
          "Qaysi savollarga to‘g‘ri javob berdi?",
          "Which questions did the child answer correctly?",
        )
      : t("Hikoyaning qaysi qismini aytib berdi?", "Which parts of the story were retold?"),
  };
  const places = keyPlaces(
    speech?.timings ?? [],
    speech?.pauses ?? [],
    proposals?.map((p) => p.word) ?? [],
  );

  const text = (
    // The panel is one and the same passage in every lens.
    <div ref={passageBox} className="relative">
      <MarkedPassage
        body={passage.body}
        mode="view"
        // A parent sees practice words underlined only where there is no rhythm to show.
        marks={plain && speech ? [] : marks}
        proposed={plain ? undefined : proposals}
        lastWord={lastWord ?? -1}
        lens={lens}
        speech={speech}
        clock={clock}
        told={sentencesWhere(true)}
        untold={sentencesWhere(false)}
        pointAt={pointed}
        onWord={plain ? undefined : (word) => setOpen(word)}
        reveal={revealing}
        plain={plain}
        className={cn(size === "hero" && "max-w-none text-reading-hero")}
      />
    </div>
  );

  return (
    <div ref={sheet} className="relative" onKeyDown={onKeyDown}>
      {!plain && <LensTabs lens={lens} onLens={setLens} values={values} id={id} />}
      <div className="rounded-sheet border border-cover-deep bg-paper p-4 sm:p-6">
        {!plain && <p className="mb-3 text-small text-ink-soft">{questions[lens]}</p>}
        <div
          id={`${id}-panel`}
          role={plain ? undefined : "tabpanel"}
          aria-labelledby={plain ? undefined : `${id}-${lens}`}
        >
          {text}
          {lens === "meaning" && (
            <Retelling
              observation={observation}
              coloured={map !== null}
              active={event}
              onEvent={map ? (i) => setEvent(event === i ? null : i) : undefined}
              onEdit={onEdit}
            />
          )}
        </div>

        {!plain && (
          <div className="mt-4 empty:hidden">
            <Legend
              lens={lens}
              marks={marks}
              proposals={proposals}
              speech={lens === "meaning" ? undefined : speech}
            />
          </div>
        )}

        {lens !== "meaning" && (
          <div className="mt-4 border-t border-rule pt-3 empty:hidden print:hidden">
            {speech && timed ? (
              plain ? (
                <Button size="large" onClick={replay.playing ? replay.pause : replay.play}>
                  {replay.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
                  {replay.playing ? "To‘xtatish" : "Ko‘rish"}
                </Button>
              ) : (
                <>
                  <RhythmBar
                    replay={replay}
                    timings={speech.timings}
                    pauses={speech.pauses}
                    marks={marks}
                    tokens={tokens}
                  />
                  {places.length > 0 && (!replay.sound || replay.canSlice) && (
                    <Button variant="text" onClick={() => replay.playParts(places)}>
                      {t("Muhim joylar", "Key places")}
                    </Button>
                  )}
                  {!replay.sound && (
                    <p className="mt-1 text-small text-ink-soft">
                      {t(
                        "Ovoz saqlanmagan, ritmi saqlangan.",
                        "The voice was not kept, only its rhythm.",
                      )}
                    </p>
                  )}
                </>
              )
            ) : lens === "rhythm" && average ? (
              <AveragePace
                seconds={average.seconds}
                wordsRead={average.words}
                targetWcpm={observation.targetWcpm}
                replay={replay}
              />
            ) : lens === "rhythm" && !plain && !speech ? (
              <div className="flex flex-col items-start gap-2">
                <p className="text-small text-ink-soft">
                  {t(
                    "Vaqt ishonchli emas, ritmni ko‘rsatib bo‘lmaydi.",
                    "The time is not reliable, so there is no rhythm to show.",
                  )}
                </p>
                {onFixTime && (
                  <Button variant="secondary" onClick={onFixTime}>
                    {t("Vaqtni tuzatish", "Correct the time")}
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>
      {label && <p className="mt-2 text-small text-ink-soft">{label}</p>}
      {open !== null && !plain && (
        <div className="z-30 sm:absolute print:hidden" style={at}>
          <WordNote
            word={open}
            tokens={tokens}
            mark={lens === "meaning" ? undefined : marks.find((m) => m.word === open)}
            proposal={
              lens === "meaning" || marks.some((m) => m.word === open)
                ? undefined
                : proposals?.find((p) => p.word === open)
            }
            speech={speech}
            onHear={
              replay.canSlice && speech?.timings[open]
                ? () => {
                    const time = speech.timings[open]!;
                    replay.playParts([
                      { from: Math.max(0, time.start - 0.05), to: time.end + 0.1 },
                    ]);
                  }
                : undefined
            }
            onClose={close}
          />
        </div>
      )}
    </div>
  );
}

/** Under the text in the meaning lens: the events in order, then the questions. */
function Retelling({
  observation,
  coloured,
  active,
  onEvent,
  onEdit,
}: {
  observation: Observation;
  coloured: boolean;
  active: number | null;
  onEvent?: (event: number) => void;
  onEdit?: () => void;
}) {
  const t = useT();
  const { passage, retell, answers } = observation;
  const asked = passage.questions.some((_, i) => answers[i]);
  if (!retell && !asked) {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <p className="text-small text-ink-soft">
          {t("Hikoya so‘ralmagan.", "The retelling was not asked for.")}
        </p>
        {onEdit && (
          <Button variant="secondary" onClick={onEdit}>
            {t("Tahrirlash", "Edit")}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="mt-5 grid gap-5 md:grid-cols-2">
      {retell && (
        <ol className="flex flex-col">
          {passage.events.map((text, i) => {
            const Row = onEvent ? "button" : "div";
            return (
              <li key={i}>
                <Row
                  {...(onEvent
                    ? {
                        type: "button" as const,
                        onClick: () => onEvent(i),
                        "aria-pressed": active === i,
                      }
                    : {})}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-between gap-3 rounded-mark px-2 py-1 text-left",
                    onEvent && "cursor-pointer hover:bg-ink-wash",
                    active === i && "bg-ink-wash",
                  )}
                >
                  <span lang="uz" className={retell[i] ? "" : "text-ink-soft"}>
                    {text}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-pen px-2.5 py-0.5 text-small",
                      retell[i]
                        ? coloured
                          ? "border border-cover-deep bg-told"
                          : "border border-cover-deep"
                        : "border border-dotted border-ink-soft text-ink-soft",
                    )}
                  >
                    {retell[i] ? t("aytdi", "told") : t("aytmadi", "not told")}
                  </span>
                </Row>
              </li>
            );
          })}
        </ol>
      )}
      {asked && (
        <QuestionResults
          passage={passage}
          answers={answers}
          outcomes={passage.quizOutcomes}
          showKey
        />
      )}
    </div>
  );
}
