import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

import { findMark, markName, nearestWord, removeMark, tapMark, wordInNextLine } from "./marks";
import { DoubleSlash, MAX_STROKES, Strokes } from "@/components/passage/Strokes";
import { differing, sentenceOf, strokeCount, type Lens } from "@/components/passage/letters";
import { formatNumber } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { tokenize, type Token } from "@/lib/score";
import type { Mark, MarkKind, ProposedMark, Speech, WordTiming } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface MarkedPassageProps {
  body: string;
  mode: "live" | "check" | "last" | "view";
  marks: Mark[];
  /** null: draw every mark, no bracket. */
  lastWord: number | null;
  /** live and check */
  pen?: MarkKind;
  proposed?: ProposedMark[];
  /** check */
  selected?: number | null;
  onMarks?: (marks: Mark[]) => void;
  onSelect?: (word: number | null) => void;
  /** last */
  onLastWord?: (word: number) => void;
  /** Keys 1, 2 and 3 choose the pen. Without it they mark the focused word instead. */
  onPen?: (pen: MarkKind) => void;
  className?: string;
  /** Which question the passage answers; "words" is the passage as it has always looked. */
  lens?: Lens;
  speech?: Speech;
  /** Meaning lens: sentences (as `sentenceOf` counts) whose event was told, and was not. */
  told?: number[];
  untold?: number[];
  /** Fade every other word. */
  pointAt?: number[] | null;
  /** Called on a tap or Enter; in "view" it turns the words into buttons. */
  onWord?: (word: number) => void;
  /** Word times for a replay when there is no recording. */
  clock?: (WordTiming | null)[];
  /** Rhythm lens: write the strokes once, fast. */
  reveal?: boolean;
  /** For a parent: ink only, and no numbers. */
  plain?: boolean;
}

const PEN_KEYS: Record<string, MarkKind> = {
  "1": "misread",
  "2": "skipped",
  "3": "self-corrected",
};

const SAID_MAX = 14;
/** A wait draws at most 30 dots, so that it never passes the width of a phone. */
const MAX_DOTS = 30;
const REVEAL = { speed: 6, seconds: 3.5 };

export function MarkedPassage({
  body,
  mode,
  marks,
  lastWord,
  pen = "misread",
  proposed,
  selected = null,
  onMarks,
  onSelect,
  onLastWord,
  onPen,
  className,
  lens = "words",
  speech,
  told,
  untold,
  pointAt,
  onWord,
  clock,
  reveal,
  plain,
}: MarkedPassageProps) {
  const t = useT();
  const { lang } = useLang();
  const hintId = useId();
  const root = useRef<HTMLDivElement>(null);
  const tokens = useMemo(() => tokenize(body), [body]);
  const [focused, setFocused] = useState<number | null>(null);
  /** The word whose mark the last action drew: only that one animates. */
  const [fresh, setFresh] = useState<number | null>(null);
  const [message, setMessage] = useState("");

  const interactive = mode !== "view" || onWord !== undefined;
  const tabStop = Math.min(focused ?? selected ?? 0, tokens.length - 1);
  /** Words after this one were not reached. */
  const end = lastWord ?? tokens.length - 1;
  const sentences = useMemo(() => sentenceOf(tokens), [tokens]);
  const rhythm = lens === "rhythm";
  const meaning = lens === "meaning";

  const times = speech?.timings ?? clock;
  const timeOf = (i: number) => (i <= end ? (times?.[i] ?? null) : null);
  /** A word nobody timed keeps its place in the replay's colouring, without any strokes. */
  const colourTime = (i: number) => {
    const own = timeOf(i);
    if (own || !times || i > end) return own;
    const next = times.slice(i + 1).find(Boolean);
    return next ? { start: next.start, end: next.start } : null;
  };
  const waitBefore = (i: number) =>
    meaning || i > end ? undefined : speech?.pauses.find((p) => p.beforeWord === i);
  const repeatsOf = (i: number) =>
    meaning || i > end ? [] : (speech?.repeats.filter((r) => r.word === i) ?? []);
  const seconds = (value: number) => `${formatNumber(value, plain ? "uz" : lang)} s`;

  const first = speech?.timings.find(Boolean)?.start ?? 0;
  const last = Math.max(0, ...(speech?.timings.map((w) => w?.end ?? 0) ?? []));
  const speed = Math.max(REVEAL.speed, (last - first) / REVEAL.seconds);
  /** Each row of strokes is written at its own moment, at `speed` times the true pace. */
  const written = (from: number, to: number) =>
    reveal && rhythm
      ? {
          writeMs: Math.max(1, ((to - from) * 1000) / speed),
          delay: { "--write-delay": `${Math.round(((from - first) * 1000) / speed)}ms` },
        }
      : { writeMs: undefined, delay: {} };
  const stoppedEarly = lastWord !== null && lastWord < tokens.length - 1;

  // A long "said" near the right edge is pushed back inside the passage.
  useLayoutEffect(() => {
    const place = () => {
      const limit = root.current?.getBoundingClientRect().right ?? 0;
      root.current?.querySelectorAll<HTMLElement>("[data-said]").forEach((el) => {
        el.style.transform = "";
        const over = el.getBoundingClientRect().right - limit;
        if (over > 0) el.style.transform = `translateX(${-over}px)`;
      });
    };
    place();
    window.addEventListener("resize", place);
    void document.fonts?.ready.then(place);
    return () => window.removeEventListener("resize", place);
  });

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);

  const buttons = () =>
    Array.from(root.current?.querySelectorAll<HTMLButtonElement>("button[data-word]") ?? []);

  function change(word: number, next: Mark[]) {
    const kind = findMark(next, word)?.kind;
    setFresh(kind ? word : null);
    setMessage(
      `${tokens[word].text}: ${kind ? markName(kind, t) : t("belgi olib tashlandi", "mark removed")}`,
    );
    onMarks?.(next);
  }

  function tap(word: number) {
    setFocused(word);
    if (mode === "view") return onWord?.(word);
    onWord?.(word);
    if (mode === "last") {
      setMessage(`${tokens[word].text}: ${t("shu yerda to‘xtadi", "stopped here")}`);
      onLastWord?.(word);
      return;
    }
    // A mark after the last word would be stored but never seen or counted.
    if (word > end) return;
    if (mode === "live") {
      change(word, tapMark(marks, word, pen));
    } else if (mode === "check") {
      const known = findMark(marks, word) || proposed?.some((p) => p.word === word);
      if (!known) change(word, tapMark(marks, word, pen));
      onSelect?.(word);
    }
  }

  function onClick(event: React.MouseEvent) {
    const hit = (event.target as Element).closest<HTMLElement>("[data-word]");
    if (hit) return tap(Number(hit.dataset.word));
    const boxes = buttons().map((b) => b.getBoundingClientRect());
    const word = nearestWord(boxes, event.clientX, event.clientY);
    if (word !== null) tap(word);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = (event.target as Element).closest<HTMLElement>("[data-word]");
    if (!target) return;
    const word = Number(target.dataset.word);
    const all = buttons();
    const move = (to: number) => all[Math.max(0, Math.min(to, all.length - 1))]?.focus();
    const boxes = () => all.map((b) => b.getBoundingClientRect());

    if (event.key === "ArrowLeft") move(word - 1);
    else if (event.key === "ArrowRight") move(word + 1);
    else if (event.key === "ArrowUp") move(wordInNextLine(boxes(), word, -1));
    else if (event.key === "ArrowDown") move(wordInNextLine(boxes(), word, 1));
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(all.length - 1);
    else if (mode === "last" || mode === "view") return;
    else if (PEN_KEYS[event.key]) {
      if (onPen) onPen(PEN_KEYS[event.key]);
      else if (word <= end) change(word, tapMark(marks, word, PEN_KEYS[event.key]));
    } else if (event.key === "Delete" || event.key === "Backspace") {
      if (findMark(marks, word)) change(word, removeMark(marks, word));
    } else if (mode === "check" && event.key.toLowerCase() === "e") {
      // The field lives in WordStrip.
      document.getElementById("word-said")?.focus();
    } else return;
    event.preventDefault();
  }

  function name(i: number): string {
    const mark = i <= end && !meaning ? findMark(marks, i) : undefined;
    const proposal =
      !mark && i <= end && !meaning ? proposed?.find((p) => p.word === i) : undefined;
    const said = (mark ?? proposal)?.said;
    let label = tokens[i].text;
    if (mark) label += `, ${markName(mark.kind, t)}`;
    if (proposal) {
      label += t(
        `, taklif: ${markName(proposal.kind, t)}, tasdiqlanmagan`,
        `, suggested: ${markName(proposal.kind, t)}, not confirmed`,
      );
    }
    if (said) label += t(`, “${said}” dedi`, `, said “${said}”`);
    if (stoppedEarly && i === lastWord) label += t(", shu yerda to‘xtadi", ", stopped here");
    return label;
  }

  /** The yellow hole in the sentence: as wide as the silence was long. */
  function gap(i: number) {
    const wait = rhythm ? waitBefore(i) : undefined;
    if (!wait) return null;
    const dots = Math.min(MAX_DOTS, strokeCount(wait.seconds));
    const after = timeOf(i);
    const from = after ? after.start - wait.seconds : null;
    const { writeMs, delay } = written(from ?? 0, after?.start ?? 0);
    return (
      <span
        key={`gap-${i}`}
        aria-hidden
        data-flip={`p${i}`}
        data-start={from ?? undefined}
        data-end={after?.start}
        className={cn(
          "relative inline-flex h-[1.5em] flex-col items-center justify-center overflow-hidden rounded-mark border-b border-marker-ink bg-marker px-1 align-middle leading-none text-marker-ink select-none",
          pointAt && !pointAt.includes(i) && "opacity-40",
        )}
        style={{ minWidth: `max(3.25rem, calc(var(--pitch) * ${dots} + 8px))` }}
      >
        <span className="flex items-center gap-1 font-sans text-[0.8125rem] font-semibold tracking-normal tabular-nums [word-spacing:normal]">
          {!plain && seconds(wait.seconds)}
          {strokeCount(wait.seconds) > MAX_DOTS && <DoubleSlash />}
        </span>
        <span
          data-n={dots}
          data-from={from ?? undefined}
          data-to={after?.start}
          className="mt-1.5 h-1 bg-[radial-gradient(circle_closest-side,currentColor_85%,transparent)] bg-[length:var(--pitch)_4px] bg-repeat-x"
          style={{
            ...delay,
            width: `calc(var(--pitch) * ${dots})`,
            animation: writeMs
              ? `stroke-write ${Math.round(writeMs)}ms steps(${dots}) var(--write-delay) backwards`
              : undefined,
          }}
        />
      </span>
    );
  }

  /** The strokes of one word, and of its repeats on a second row. */
  function strokes(i: number, faded: boolean) {
    const time = timeOf(i);
    if (!rhythm || !speech || !time) return null;
    if (findMark(marks, i)?.kind === "skipped") return null;
    const count = strokeCount(time.end - time.start);
    const { writeMs, delay } = written(time.start, time.end);
    const tone = faded ? "soft" : "ink";
    return (
      <Under>
        <span
          data-from={time.start}
          data-to={time.end}
          className="absolute top-[0.42em] left-0 flex items-end gap-1"
          style={delay}
        >
          <Strokes count={count} writeMs={writeMs} tone={tone} />
          {count > MAX_STROKES && (
            <span className="font-sans text-[0.8125rem] leading-none whitespace-nowrap tabular-nums [word-spacing:normal]">
              {seconds(time.end - time.start)}
            </span>
          )}
        </span>
        {repeatsOf(i).map(
          (r, n) =>
            // A false start that shares its word's time has no strokes of its own.
            r.start !== null &&
            r.end !== null &&
            (r.start < time.start || r.end > time.end) && (
              <span
                key={n}
                data-from={r.start}
                data-to={r.end}
                className="absolute top-[calc(0.42em+19px)] left-0 flex origin-top-left scale-y-[0.6] items-end"
                style={written(r.start, r.end).delay}
              >
                <Strokes
                  count={strokeCount(r.end - r.start)}
                  writeMs={written(r.start, r.end).writeMs}
                  tone={tone}
                />
              </span>
            ),
        )}
      </Under>
    );
  }

  function word(token: Token, i: number) {
    const reached = i <= end;
    const mark = reached && !meaning ? findMark(marks, i) : undefined;
    const proposal = !mark && reached && !meaning ? proposed?.find((p) => p.word === i) : undefined;
    const isSelected = selected === i && (mode === "check" || !!proposal);
    const faded = !!pointAt && !pointAt.includes(i);
    const time = timeOf(i);
    const count = rhythm && speech && time ? strokeCount(time.end - time.start) : 0;
    const content = (
      <>
        {lens === "words" && waitBefore(i) && (
          <span
            aria-hidden
            data-flip={`p${i}`}
            className="pointer-events-none absolute -inset-x-[3px] top-[calc(50%-0.66em)] -z-10 h-[1.4em] rounded-mark border-b border-marker-ink bg-marker"
          />
        )}
        {(isSelected || proposal) && (
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute -inset-x-[3px] bottom-[0.3em] -z-10 rounded-mark",
              // A selection encloses the word written above, so its outline never crosses it.
              isSelected && (mark ?? proposal)?.said ? "top-0" : "top-[0.5em]",
              isSelected ? "bg-ink-wash outline-2 outline-ink" : "bg-pencil-wash",
            )}
          />
        )}
        {token.text}
        <Annotation
          word={token.text}
          mark={mark}
          proposal={proposal}
          animate={mode !== "view" && fresh === i}
          said={lens === "words" && !plain}
          plain={plain}
        />
      </>
    );
    const style = cn(
      "relative isolate inline-block",
      !plain && (proposal || (mark && mark.kind !== "self-corrected")) && "text-pen",
    );
    const colour = colourTime(i);
    return (
      <span
        key={i}
        data-w={i}
        data-flip={`w${i}`}
        data-start={colour?.start}
        data-end={colour?.end}
        className={cn(
          "relative inline-block rounded-mark transition-colors duration-[160ms]",
          (!reached || faded) && "text-ink-soft",
        )}
        style={
          count
            ? {
                minWidth: `calc(var(--pitch) * ${Math.min(count, MAX_STROKES)} + ${count > MAX_STROKES ? 64 : 2}px)`,
              }
            : undefined
        }
      >
        {repeatsOf(i).length > 0 && <Loop />}
        {token.before}
        {interactive ? (
          <button
            type="button"
            data-word={i}
            tabIndex={i === tabStop ? 0 : -1}
            aria-label={name(i)}
            aria-pressed={mode === "check" ? isSelected : undefined}
            onFocus={() => setFocused(i)}
            className={cn(
              style,
              "cursor-pointer rounded-mark [word-spacing:inherit] active:bg-ink-wash",
            )}
          >
            {content}
            {strokes(i, faded || !reached)}
          </button>
        ) : (
          <span className={style}>
            {content}
            {strokes(i, faded || !reached)}
          </span>
        )}
        {token.after}
        {stoppedEarly && i === lastWord && <Bracket plain={plain} />}
      </span>
    );
  }

  const paragraphs: { token: Token; i: number }[][][] = [];
  tokens.forEach((token, i) => {
    const paragraph = (paragraphs[token.paragraph] ??= []);
    (paragraph[sentences[i]] ??= []).push({ token, i });
  });

  const passage = paragraphs.filter(Boolean).map((groups, p) => (
    <p key={p} className="mt-[0.6em] first:mt-0">
      {groups.map((words, sentence) => [
        <span
          key={sentence}
          data-sentence={sentence}
          className={cn(
            meaning &&
              told?.includes(sentence) &&
              "box-decoration-clone rounded-[2px] bg-told shadow-[-4px_0_0_var(--color-told),-6px_0_0_var(--color-cover-deep),4px_0_0_var(--color-told)]",
            meaning &&
              !told?.includes(sentence) &&
              untold?.includes(sentence) &&
              "border-b-2 border-dotted border-ink-soft box-decoration-clone text-ink-soft",
          )}
        >
          {words.flatMap(({ token, i }, at) => [
            at > 0 && " ",
            gap(i),
            rhythm && waitBefore(i) && " ",
            word(token, i),
          ])}
        </span>,
        " ",
      ])}
    </p>
  ));
  const look = "relative max-w-[58ch] font-reading text-reading select-none";
  // After the caller's classes: a text size among them would otherwise drop the line height.
  const spacing =
    // The room for strokes and the wider spaces are only for a reading that has them.
    rhythm && speech
      ? "leading-[max(2.9em,68px)] [word-spacing:0.35em]"
      : "leading-[max(2.2em,48px)] [word-spacing:0.12em]";

  const stops = meaning
    ? []
    : [
        ...(speech?.pauses ?? [])
          .filter((p) => p.beforeWord <= end && tokens[p.beforeWord])
          .map((p) =>
            t(
              `“${tokens[p.beforeWord].text}” oldidan ${formatNumber(p.seconds, "uz")} soniya to‘xtadi`,
              `Stopped ${formatNumber(p.seconds, "en")} seconds before “${tokens[p.beforeWord].text}”`,
            ),
          ),
        ...(speech?.repeats ?? [])
          .filter((r) => r.word <= end && tokens[r.word])
          .map((r) =>
            t(`“${tokens[r.word].text}” so‘zini qaytardi`, `Repeated “${tokens[r.word].text}”`),
          ),
      ];
  const heard = rhythm && stops.length > 0 && (
    <ul className="sr-only" aria-label={t("To‘xtashlar va qaytarishlar", "Stops and repeats")}>
      {stops.map((stop, i) => (
        <li key={i}>{stop}</li>
      ))}
    </ul>
  );

  if (!interactive) {
    const missed = marks
      .filter((m) => m.kind !== "self-corrected" && m.word <= end && tokens[m.word])
      .sort((a, b) => a.word - b.word);
    return (
      <div
        ref={root}
        lang="uz"
        data-lens={lens}
        className={cn(look, "select-text", className, spacing)}
      >
        <div aria-hidden>{passage}</div>
        <div className="sr-only">
          {body.split("\n").map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {missed.length > 0 && (
            <ul aria-label={t("Xato o‘qilgan so‘zlar", "Missed words")}>
              {missed.map((m) => (
                <li key={m.word}>{name(m.word)}</li>
              ))}
            </ul>
          )}
          {stoppedEarly && lastWord >= 0 && <p>{name(lastWord)}</p>}
        </div>
        {heard}
      </div>
    );
  }

  return (
    <div
      ref={root}
      lang="uz"
      data-lens={lens}
      role="group"
      aria-label={t(`Matn, ${tokens.length} so‘z`, `Passage, ${tokens.length} words`)}
      aria-describedby={hintId}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className={cn(look, "touch-manipulation", mode === "live" && "pb-[40vh]", className, spacing)}
    >
      <span id={hintId} className="sr-only">
        {mode === "view"
          ? t(
              "Strelkalar bilan so‘z tanlang, Enter bilan oching.",
              "Choose a word with the arrow keys, open it with Enter.",
            )
          : t(
              "Strelkalar bilan so‘z tanlang, Enter bilan belgilang.",
              "Choose a word with the arrow keys, mark it with Enter.",
            )}
      </span>
      {passage}
      {heard}
      <span aria-live="polite" className="sr-only">
        {message}
      </span>
    </div>
  );
}

/** Gives the baseline without putting a letter into the text that can be selected or read. */
const STRUT = "invisible w-0 overflow-hidden before:content-['x']";

/** A zero-height row lying exactly on the text baseline of the word, for what goes under it. */
function Under({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-0 flex items-baseline text-left select-none"
    >
      <span className={STRUT} />
      <span className="relative h-0 flex-1">{children}</span>
    </span>
  );
}

/** A 1.5px pencil stroke, 4 on and 3 off. */
const DASHES =
  "h-[1.5px] bg-[repeating-linear-gradient(90deg,var(--color-pencil)_0_4px,transparent_4px_7px)]";

/**
 * The teacher's (or the machine's) marks over one word. They are absolutely positioned, so
 * words never move. The inner zero-height flex item sits exactly on the text baseline,
 * whatever the font metrics, and every offset is measured from it.
 */
function Annotation({
  word,
  mark,
  proposal,
  animate,
  said: showSaid,
  plain,
}: {
  word: string;
  mark?: Mark;
  proposal?: ProposedMark;
  animate: boolean;
  said: boolean;
  plain?: boolean;
}) {
  const drawn = mark ?? proposal;
  if (!drawn) return null;
  const pencil = !mark;
  const said = drawn.kind === "skipped" || !showSaid ? undefined : drawn.said;
  const shown = said && said.length > SAID_MAX ? `${said.slice(0, SAID_MAX - 1)}…` : said;
  // Shared letters are written lightly, the ones that differ heavily.
  const [start, wrong, end] = differing(word, shown ?? "");
  const stroke = pencil ? DASHES : plain ? "h-0.5 bg-ink" : "h-0.5 bg-pen print:bg-current";
  return (
    <span
      aria-hidden
      data-mark={drawn.kind}
      className="pointer-events-none absolute inset-0 flex items-baseline select-none"
    >
      <span className={STRUT} />
      <span className={cn("relative h-0 flex-1", animate && "animate-pen")}>
        {(drawn.kind === "misread" || (plain && drawn.kind === "skipped")) && (
          <span className={cn("absolute inset-x-0 top-[0.18em] -rotate-1", stroke)} />
        )}
        {drawn.kind === "skipped" && !plain && (
          <span
            className={cn("absolute -inset-x-[3px] top-[calc(-0.26em-1px)] -rotate-2", stroke)}
          />
        )}
        {drawn.kind === "self-corrected" && !plain && (
          <svg
            viewBox="0 0 9 12"
            className="absolute top-[calc(-0.75em-5px)] left-[calc(100%-5px)] h-3 w-[9px] overflow-visible text-pen"
            fill="none"
          >
            <path
              d="M7 1V7C7 11 2 11 2 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
        {shown && (
          <span className="absolute top-[calc(-0.76em-2px)] left-0 h-0">
            <span
              data-said
              className={cn(
                "absolute bottom-0 left-0 text-said whitespace-nowrap [word-spacing:normal]",
                pencil ? "text-pencil" : "text-pen",
              )}
            >
              <span className="font-[450]">{start}</span>
              <span className="font-bold">{wrong}</span>
              <span className="font-[450]">{end}</span>
              {pencil && "?"}
            </span>
          </span>
        )}
      </span>
    </span>
  );
}

/** "Said again": a small loop before the word. */
function Loop() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      fill="none"
      className="pointer-events-none absolute top-[calc(50%-1.05em)] -left-2 size-3 text-ink"
    >
      <path
        d="M3 10C0 7 1 2 6 2s6 5 3 7M9 9V5.5M9 9h3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** "Stopped here": a closing bracket after the word. */
function Bracket({ plain }: { plain?: boolean }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-full flex items-baseline"
    >
      <span className={STRUT} />
      <span className="relative h-0 w-0">
        <span
          className={cn(
            "absolute top-[-1em] left-px h-[1.3em] w-[5px] border-y-2 border-r-2",
            plain ? "border-ink" : "border-pen",
          )}
        />
      </span>
    </span>
  );
}
