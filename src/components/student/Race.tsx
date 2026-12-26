/**
 * Two readings of one text on one page: two rows of strokes under each word, started at the
 * same moment, each at its true speed.
 */
import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";

import { strokeCount } from "@/components/passage/letters";
import { paint } from "@/components/passage/paint";
import { MAX_STROKES, Strokes } from "@/components/passage/Strokes";
import { prefersReducedMotion } from "@/components/passage/useFlip";
import { useReplay } from "@/components/passage/useReplay";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { speakingSpan, tokenize } from "@/lib/score";
import type { Speech, WordTiming } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_DOTS = 30;

/** One reading on the race clock, which starts at its first word. */
function lane(speech: Speech) {
  const span = speakingSpan(speech.timings, speech.restartedFrom)!;
  const first = Math.min(
    speech.restartedFrom ?? Infinity,
    ...speech.timings.flatMap((w) => (w ? [w.start] : [])),
  );
  const words = speech.timings.map(
    (w): WordTiming | null => w && { start: w.start - first, end: w.end - first },
  );
  const waits = new Map(
    speech.pauses.flatMap((p) => {
      const after = words[p.beforeWord];
      return after
        ? [[p.beforeWord, { from: after.start - p.seconds, to: after.start, seconds: p.seconds }]]
        : [];
    }),
  );
  return { length: span.seconds, words, waits };
}

export function Race({
  body,
  earlier,
  later,
  result,
  pointed,
}: {
  body: string;
  earlier: Speech;
  later: Speech;
  /** How long each took, in words. */
  result: string;
  pointed: number | null;
}) {
  const t = useT();
  const { lang } = useLang();
  const root = useRef<HTMLDivElement>(null);
  const tokens = useMemo(() => tokenize(body), [body]);
  const lanes = useMemo(() => [lane(earlier), lane(later)], [earlier, later]);
  const total = Math.max(lanes[0].length, lanes[1].length);
  const replay = useReplay({ timings: [{ start: 0, end: total }], pauses: [] });
  const names = [t("Oldin", "Earlier"), t("Keyin", "Later")];
  const { subscribe } = replay;

  useEffect(
    () =>
      subscribe((state) => {
        const el = root.current;
        if (!el) return;
        const still = prefersReducedMotion();
        paint(el, state, still);
        el.querySelectorAll<HTMLElement>("[data-lane]").forEach((track) => {
          const length = Number(track.dataset.lane);
          const at = state.active ? Math.min(state.time, length) : length;
          const lit = track.querySelector<HTMLElement>("[data-lit]")!;
          lit.style.clipPath = still ? "" : `inset(0 ${100 - (at / length) * 100}% 0 0)`;
          const clock = track.nextElementSibling!;
          const text = `${formatNumber(at, lang)} s`;
          if (clock.textContent !== text) clock.textContent = text;
        });
      }),
    [subscribe, lang],
  );

  function toggle() {
    if (replay.playing) return replay.pause();
    replay.play();
    // The words and both rows are what is watched: bring them up to the top.
    root.current?.scrollIntoView({
      block: "start",
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  function wait(n: number, i: number) {
    const own = lanes[n].waits.get(i);
    if (!own) return <span className="block h-7" />;
    const dots = Math.min(MAX_DOTS, strokeCount(own.seconds));
    return (
      <span
        data-from={own.from}
        data-to={own.to}
        className={cn("flex h-7 items-center", n === 0 && "opacity-70")}
      >
        <span
          className="flex h-6 flex-col items-center justify-center rounded-mark border-b border-marker-ink bg-marker px-1 text-marker-ink"
          style={{ minWidth: `max(3rem, calc(var(--pitch) * ${dots} + 8px))` }}
        >
          <span className="font-sans text-[0.75rem] leading-none font-semibold tabular-nums">
            {formatNumber(own.seconds, lang)} s
          </span>
          <span
            data-n={dots}
            className="mt-1 h-1 bg-[radial-gradient(circle_closest-side,currentColor_85%,transparent)] bg-[length:var(--pitch)_4px] bg-repeat-x"
            style={{ width: `calc(var(--pitch) * ${dots})` }}
          />
        </span>
      </span>
    );
  }

  function row(n: number, i: number) {
    const time = lanes[n].words[i];
    if (!time) return <span className="block h-7" />;
    const count = strokeCount(time.end - time.start);
    return (
      <span
        data-start={time.start}
        data-end={time.end}
        className={cn(
          "flex h-7 items-center rounded-mark data-[now=now]:bg-ink-wash",
          n === 0 ? "text-ink-soft opacity-70" : "text-ink",
        )}
      >
        <span data-from={time.start} data-to={time.end} className="inline-flex">
          <Strokes count={count} />
          {count > MAX_STROKES && (
            <span className="ml-1 font-sans text-[0.75rem] tabular-nums">
              {formatNumber(time.end - time.start, lang)} s
            </span>
          )}
        </span>
      </span>
    );
  }

  return (
    <div
      ref={root}
      onKeyDown={(e) => {
        if (e.key.toLowerCase() !== "p" || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        toggle();
      }}
    >
      <ul className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-small text-ink-soft">
        <li className="flex items-center gap-2">
          <span className="opacity-70">
            <Strokes count={5} tone="soft" />
          </span>
          {names[0]}
        </li>
        <li className="flex items-center gap-2">
          <Strokes count={5} />
          <span className="text-ink">{names[1]}</span>
        </li>
        <li>{t("5 ta tayoqcha = 1 soniya", "5 strokes = 1 second")}</li>
        <li className="flex items-center gap-2">
          <span className="inline-block h-3.5 w-6 rounded-mark border-b border-marker-ink bg-marker" />
          {t("Kutib qoldi", "Waited")}
        </li>
      </ul>

      <p lang="uz" className="flex flex-wrap items-start gap-x-3 gap-y-4 font-reading text-reading">
        {tokens.map((token, i) => (
          <span key={i} className="inline-flex items-start gap-1">
            {(lanes[0].waits.has(i) || lanes[1].waits.has(i)) && (
              <span aria-hidden className="inline-flex flex-col items-start">
                <span className="block h-[1.6em]" />
                {wait(0, i)}
                {wait(1, i)}
              </span>
            )}
            <span className="inline-flex flex-col">
              <span
                className={cn(
                  "h-[1.6em] leading-[1.6] whitespace-nowrap",
                  pointed === i && "rounded-mark bg-ink-wash outline-2 outline-ink",
                )}
              >
                {token.before}
                {token.text}
                {token.after}
              </span>
              <span aria-hidden className="contents">
                {row(0, i)}
                {row(1, i)}
              </span>
            </span>
          </span>
        ))}
      </p>

      <ul className="sr-only" aria-label={t("To‘xtashlar", "Stops")}>
        {lanes.flatMap((own, n) =>
          [...own.waits].map(([word, w]) => (
            <li key={`${n}-${word}`}>
              {names[n]}:{" "}
              {t(
                `“${tokens[word]?.text}” oldidan ${formatNumber(w.seconds, "uz")} soniya to‘xtadi`,
                `stopped ${formatNumber(w.seconds, "en")} seconds before “${tokens[word]?.text}”`,
              )}
            </li>
          )),
        )}
      </ul>

      {/* Stays in reach while the text is longer than the screen. */}
      <div className="sticky bottom-0 -mx-3 mt-5 border-t border-rule bg-paper px-3 py-3 sm:-mx-6 sm:px-6 print:hidden">
        <div aria-hidden className="flex flex-col gap-1.5">
          {lanes.map((own, n) => (
            <div key={n} className="grid grid-cols-[3.25rem_1fr_3.5rem] items-center gap-2">
              <span className="text-small">{names[n]}</span>
              <span
                data-lane={own.length}
                className="relative block h-4"
                style={{ width: `${(own.length / total) * 100}%` }}
              >
                <Track own={own} total={own.length} faint />
                <span data-lit className="absolute inset-0">
                  <Track own={own} total={own.length} />
                </span>
              </span>
              <span className="text-right text-small whitespace-nowrap tabular-nums" />
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button size="large" onClick={toggle}>
            {replay.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
            {replay.playing ? t("To‘xtatish", "Stop") : t("Birga boshlash", "Start together")}
          </Button>
          <p className="min-w-0 flex-1 font-[560] tabular-nums">{result}</p>
        </div>
      </div>
    </div>
  );
}

/** One reading as a line: words in ink, waits in yellow, as long as it lasted. */
function Track({
  own,
  total,
  faint,
}: {
  own: ReturnType<typeof lane>;
  total: number;
  faint?: boolean;
}) {
  const place = (from: number, to: number) => ({
    left: `${(from / total) * 100}%`,
    width: `max(1px, calc(${((to - from) / total) * 100}% - 1px))`,
  });
  return (
    <span className={cn("absolute inset-0", faint && "opacity-25")}>
      {[...own.waits.values()].map((w) => (
        <span
          key={w.from}
          className="absolute inset-y-0 rounded-[2px] border border-marker-ink bg-marker"
          style={place(w.from, w.to)}
        />
      ))}
      {own.words.map(
        (w, i) =>
          w && (
            <span
              key={i}
              className="absolute top-1 h-2 rounded-[1px] bg-ink"
              style={place(w.start, w.end)}
            />
          ),
      )}
    </span>
  );
}
