/**
 * The instrument on the landing page: four real responses of the speech service on one page.
 * The visitor watches, taps words and, where the program proposes errors, decides like a teacher.
 */
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import {
  CHIPS,
  confirmed,
  observationOf,
  READINGS,
  SILENCE_SECONDS,
  WORDS,
  type Chip,
  type Decisions,
} from "./reading";
import { Finding } from "@/components/Finding";
import { findingWhy } from "@/components/finding-copy";
import { InsightList } from "@/components/insight/InsightList";
import { PatternCard } from "@/components/insight/PatternCard";
import {
  INSIGHT_LENS,
  patternOf,
  selectInsights,
  type Insight,
} from "@/components/insight/insights";
import type { Lens } from "@/components/passage/letters";
import { ReadingSheet } from "@/components/passage/ReadingSheet";
import { prefersReducedMotion } from "@/components/passage/useFlip";
import { Button } from "@/components/ui/button";
import { formatPercent } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { score } from "@/lib/score";
import { TEST_PASSAGE } from "@/lib/test-reading";
import { cn } from "@/lib/utils";

const FIRST_LENS: Record<Chip, Lens> = {
  hesitant: "rhythm",
  errors: "words",
  perfect: "rhythm",
  silence: "words",
};

const EVENTS_EN = [
  "Akmal remembers that the exercise book is at home",
  "Goes back home",
  "Takes the exercise book",
  "The bus leaves",
  "Walks to school",
  "Checks the bag the next day",
];

export function Stage() {
  const t = useT();
  const { lang } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const [chip, setChip] = useState<Chip>("errors");
  const [lens, setLens] = useState<Lens>("words");
  /** The reveal is the page's one automatic motion: only before the visitor does anything. */
  const [first, setFirst] = useState(true);
  const [decisions, setDecisions] = useState<Decisions>({});
  const [retell, setRetell] = useState<boolean[] | null>(null);
  const [insight, setInsight] = useState<Insight | null>(null);

  const reading = READINGS[chip];
  const silence = chip === "silence";
  const proposals = chip === "errors" ? reading.marks : [];
  const open = proposals.filter((p) => decisions[p.word] === undefined);
  const marks = confirmed(proposals, decisions);
  const observation = observationOf(reading, marks, silence ? null : retell);
  const pattern = chip === "errors" ? patternOf(observation) : null;
  const insights = chip === "hesitant" || chip === "perfect" ? selectInsights(observation) : [];
  const asking = chip === "errors" && lens !== "meaning" ? open[0] : undefined;

  function choose(next: Chip) {
    setFirst(false);
    setChip(next);
    setLens(FIRST_LENS[next]);
    setInsight(null);
  }

  // The word being asked about is ringed on the page.
  useEffect(() => {
    const word = asking && root.current?.querySelector<HTMLElement>(`[data-w="${asking.word}"]`);
    if (!word) return;
    word.setAttribute("data-asking", "");
    return () => word.removeAttribute("data-asking");
  });

  // The word asked about is never left behind the question at the foot of the screen.
  const askedWord = asking?.word;
  useEffect(() => {
    if (first || askedWord === undefined) return;
    root.current?.querySelector(`[data-w="${askedWord}"]`)?.scrollIntoView?.({
      block: "nearest",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [askedWord, first]);

  // The page's own replay button also answers to the large one above the page.
  const [playing, setPlaying] = useState(false);
  const barButton = () =>
    root.current?.querySelector('[role="slider"]')?.previousElementSibling as
      HTMLButtonElement | null | undefined;
  const stopName = t("To‘xtatish", "Stop");
  useEffect(() => {
    const update = () => setPlaying(barButton()?.getAttribute("aria-label") === stopName);
    update();
    const observer = new MutationObserver(update);
    observer.observe(root.current!, {
      subtree: true,
      childList: true,
      attributeFilter: ["aria-label"],
    });
    return () => observer.disconnect();
  }, [stopName]);

  function watch() {
    setFirst(false);
    if (lens !== "rhythm") flushSync(() => setLens("rhythm"));
    const button = barButton();
    button?.click();
    if (!playing) {
      root.current?.querySelector('[role="tabpanel"]')?.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
  }

  // Yes turns pencil into pen: the stroke is drawn across.
  const drawn = useRef<number | null>(null);
  useEffect(() => {
    const word = drawn.current;
    drawn.current = null;
    if (word === null || prefersReducedMotion()) return;
    root.current
      ?.querySelector(`[data-w="${word}"] [data-mark] > span:last-child`)
      ?.animate?.(
        [{ clipPath: "inset(-1em 100% -1em -6px)" }, { clipPath: "inset(-1em -6em -1em -6px)" }],
        { duration: 180, easing: "cubic-bezier(.3,0,.2,1)" },
      );
  });

  // The habit comes into view the moment it is found.
  const card = useRef<HTMLDivElement>(null);
  const found = pattern !== null;
  const wasFound = useRef(false);
  useEffect(() => {
    if (found && !wasFound.current) {
      card.current?.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
    wasFound.current = found;
  }, [found]);

  const verdict = useRef<HTMLDivElement>(null);
  const answered = chip === "errors" && open.length === 0 && proposals.length > 0;
  const wasAnswered = useRef(answered);
  useEffect(() => {
    if (answered && !wasAnswered.current && lens !== "meaning") {
      verdict.current?.focus({ preventScroll: true });
      verdict.current?.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
    wasAnswered.current = answered;
  }, [answered, lens]);

  function decide(word: number, yes: boolean) {
    setFirst(false);
    if (yes) drawn.current = word;
    setDecisions((d) => ({ ...d, [word]: yes }));
  }

  const names: Record<Chip, string> = {
    hesitant: t("To‘xtab o‘qish", "Stopping often"),
    errors: t("So‘z o‘rtasini tushirish", "Dropping the middle"),
    perfect: t("Ravon o‘qish", "Reading smoothly"),
    silence: t("Jimlik", "Silence"),
  };
  const result = score(observation);
  const current = open[0];

  return (
    <div ref={root}>
      {/* The desk: the cover ends just above the foot of the page, which hangs over onto white. */}
      <div className="relative px-4 sm:px-6 lg:px-8">
        <div aria-hidden className="absolute inset-x-0 -top-px bottom-12 bg-cover" />
        <div className="relative mx-auto max-w-desk">
          <div className="flex flex-col gap-2 pb-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p id="chips-label" className="mb-1.5 text-small">
                {t(
                  "Kompyuter ovozi o‘qigan to‘rtta sinov yozuvi",
                  "Four test recordings, read by a computer voice",
                )}
              </p>
              <div
                role="group"
                aria-labelledby="chips-label"
                className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
              >
                {CHIPS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={chip === name}
                    onClick={() => choose(name)}
                    onFocus={(e) =>
                      e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })
                    }
                    className={cn(
                      "min-h-11 shrink-0 cursor-pointer rounded-pen border border-ink px-4 font-[560] whitespace-nowrap",
                      chip === name ? "bg-ink text-paper" : "bg-paper hover:bg-ink-wash",
                    )}
                  >
                    {names[name]}
                  </button>
                ))}
              </div>
            </div>
            {!silence && (
              <Button size="large" onClick={watch} className="shrink-0 px-6 lg:min-w-64">
                {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
                {playing
                  ? t("To‘xtatish", "Stop")
                  : t("O‘qilishini ko‘rish", "Watch it being read")}
              </Button>
            )}
          </div>

          {/* The list under the text is replaced below by one the visitor can tick. */}
          <div className="[&_[data-asking]]:outline-2 [&_[data-asking]]:outline-offset-4 [&_[data-asking]]:outline-ink [&_[data-w]]:scroll-mt-16 [&_[data-w]]:scroll-mb-56 [&_[role=tabpanel]>*+*]:hidden">
            <ReadingSheet
              key={chip}
              observation={observation}
              proposals={open}
              lens={lens}
              onLens={(next) => {
                setFirst(false);
                setInsight(null);
                setLens(next);
              }}
              reveal={first}
              pointAt={insight?.words.length ? insight.words : null}
              size="hero"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-desk px-4 pt-3 sm:px-6 lg:px-8">
        <p className="max-w-[80ch] text-small">
          {t(
            "Bu sinov yozuvi: matnni bola emas, kompyuter ovozi o‘qigan. Tahlil haqiqiy, natija qo‘lda yozilmagan.",
            "A test recording: the reader is a computer voice, not a child. The analysis is real; no result was typed in.",
          )}
        </p>
        {lang === "en" && (
          <p className="mt-1 max-w-[80ch] text-small text-ink-soft">
            The text is in Uzbek. Akmal forgets an exercise book at home, goes back for it, misses
            the bus and has to walk to school.
          </p>
        )}

        {silence && (
          <div className="mt-6" role="status">
            {/* One dot for every fifth of a second that was sent. */}
            <p aria-hidden className="flex flex-wrap gap-[5px]">
              {Array.from({ length: SILENCE_SECONDS * 5 }, (_, i) => (
                <span
                  key={i}
                  className={cn("size-1.5 rounded-pen bg-ink-soft", (i + 1) % 5 === 0 && "mr-2")}
                />
              ))}
            </p>
            <p className="mt-3 type-title max-w-[28ch]">
              {t(
                `${SILENCE_SECONDS} soniya jimlik yuborildi. Xizmat birorta so‘z qaytarmadi, shuning uchun natija ham yo‘q.`,
                `We sent ${SILENCE_SECONDS} seconds of silence. The service returned no words, so there is no result.`,
              )}
            </p>
          </div>
        )}

        {!silence && lens === "meaning" && (
          <fieldset className="mt-5">
            <legend className="max-w-[62ch]">
              {t(
                "Kompyuter ovozi hikoyani aytib bermagan. Voqealarni o‘zingiz belgilab ko‘ring.",
                "The computer voice did not retell the story. Tick the events yourself.",
              )}
            </legend>
            <div className="mt-2 grid gap-x-8 md:grid-cols-2">
              {TEST_PASSAGE.events.map((event, i) => (
                <label
                  key={event}
                  className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-rule py-1.5"
                >
                  <input
                    type="checkbox"
                    className="size-5 shrink-0"
                    checked={retell?.[i] ?? false}
                    onChange={(e) =>
                      setRetell(
                        TEST_PASSAGE.events.map((_, n) =>
                          n === i ? e.target.checked : (retell?.[n] ?? false),
                        ),
                      )
                    }
                  />
                  <span>
                    <span lang="uz">{event}</span>
                    {lang === "en" && (
                      <span className="block text-small text-ink-soft">{EVENTS_EN[i]}</span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {(chip === "hesitant" || chip === "perfect") && lens !== "meaning" && (
          <p className="mt-3 max-w-[80ch] text-small text-ink-soft">
            {t(
              "Dastur mos kelmagan so‘z topmadi. Bu xatosiz o‘qidi degani emas.",
              "The program found no mismatches. That does not mean there were no errors.",
            )}
          </p>
        )}
      </div>

      {/* A child of the whole stage, so the question can stay at the foot of the screen. */}
      {chip === "errors" && lens !== "meaning" && (
        <>
          {pattern && (
            <div
              ref={card}
              className="mx-auto mt-6 max-w-desk scroll-mb-56 animate-finding px-4 sm:px-6 lg:px-8"
            >
              <h2 className="mb-3 type-heading">
                {t("Bir odat ko‘rindi", "A habit has appeared")}
              </h2>
              <div className="flex flex-wrap items-center gap-6">
                <PatternCard pattern={pattern} />
                <p className="max-w-[34ch] type-insight">
                  {
                    selectInsights(observation).find((i) => i.kind === pattern.kind)?.text[
                      lang === "uz" ? 0 : 1
                    ]
                  }
                </p>
              </div>
            </div>
          )}
          {current ? (
            <div className="sticky bottom-0 z-20 mt-4 border-y border-cover-deep bg-leaf px-4 py-3 sm:px-6 lg:px-8">
              <div className="mx-auto flex max-w-desk flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div aria-live="polite">
                  <p className="text-small text-ink-soft tabular-nums">
                    {t(
                      `${open.length} ta taklif sizning qaroringizni kutyapti.`,
                      `${open.length} ${open.length === 1 ? "suggestion is" : "suggestions are"} waiting for your decision.`,
                    )}
                  </p>
                  <p className="type-insight">
                    {current.kind === "skipped"
                      ? t(
                          `Yozuvda “${WORDS[current.word]}” eshitilmadi. Tashlab ketdimi?`,
                          `“${WORDS[current.word]}” is not in the recording. Was it skipped?`,
                        )
                      : t(
                          `Yozuvda “${current.said}” eshitildi. Shundaymi?`,
                          `The recording sounds like “${current.said}”. Is that right?`,
                        )}
                  </p>
                  <p className="text-small text-ink-soft max-sm:hidden">
                    {t(
                      "Haqiqiy tinglashda o‘qituvchi avval shu joyni eshitadi. Bu yerda ovoz yo‘q: o‘zingiz hal qiling.",
                      "In a real session the teacher hears that place first. There is no sound here: you decide.",
                    )}
                  </p>
                </div>
                <div className="grid shrink-0 grid-cols-2 gap-2">
                  <Button size="large" onClick={() => decide(current.word, true)}>
                    {t("Ha, xato", "Yes, an error")}
                  </Button>
                  <Button
                    size="large"
                    variant="secondary"
                    onClick={() => decide(current.word, false)}
                  >
                    {t("Yo‘q, to‘g‘ri o‘qidi", "No, read correctly")}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              ref={verdict}
              tabIndex={-1}
              className="mx-auto mt-6 max-w-desk animate-finding px-4 sm:px-6 lg:px-8"
            >
              <div className="border-l-[3px] border-ink pl-4">
                <Finding score={result} targetWcpm={null} compact />
                <p className="mt-2 max-w-[62ch]">
                  {result.reason === "no-target" && result.accuracy !== null
                    ? t(
                        `Siz tasdiqlagan belgilar bo‘yicha aniqlik ${formatPercent(result.accuracy)}. Sur’at maqsadi va hikoyasiz xulosa chiqarilmaydi.`,
                        `By the marks you confirmed, accuracy is ${formatPercent(result.accuracy)}. Without a pace target and a retelling there is no conclusion.`,
                      )
                    : findingWhy(result, null, lang)}
                </p>
                <Button variant="text" onClick={() => setDecisions({})}>
                  {t("Boshidan boshlash", "Start over")}
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {lens !== "meaning" && insights.length > 0 && (
        <div className="mx-auto mt-4 max-w-desk px-4 sm:px-6 lg:px-8">
          <div className="max-w-sheet">
            <InsightList
              key={chip}
              insights={insights}
              active={insight?.id ?? null}
              onPoint={(words, next) => {
                setFirst(false);
                setInsight(words && next ? next : null);
                if (words && next) setLens(INSIGHT_LENS[next.kind]);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
