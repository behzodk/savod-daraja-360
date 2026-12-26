/** The whole reading at a glance, and the handle to move through it. */
import { Pause as PauseIcon, Play } from "lucide-react";
import { useEffect, useRef } from "react";

import type { Replay } from "./useReplay";
import { formatClock } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Token } from "@/lib/score";
import type { Mark, Pause, WordTiming } from "@/lib/types";
import { cn } from "@/lib/utils";

export function RhythmBar({
  replay,
  timings,
  pauses,
  marks,
  tokens,
}: {
  replay: Replay;
  timings: (WordTiming | null)[];
  pauses: Pause[];
  marks: Mark[];
  tokens: Token[];
}) {
  const t = useT();
  const { lang } = useLang();
  const track = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const at = useRef(replay.from);
  const { from, to, subscribe } = replay;
  const length = to - from || 1;
  const percent = (time: number) =>
    `${Math.min(100, Math.max(0, ((time - from) / length) * 100))}%`;

  const timed = timings.flatMap((time, word) => (time ? [{ word, ...time }] : []));
  /** The word being said at `time`, or the last one said before it. */
  const current = (time: number) => {
    let found = 0;
    for (let i = 0; i < timed.length; i++) if (timed[i].start <= time + 0.001) found = i;
    return found;
  };

  const describe = () => {
    const word = timed[current(at.current)];
    const el = track.current;
    if (!el || !word) return;
    el.setAttribute("aria-valuenow", String(current(at.current) + 1));
    el.setAttribute(
      "aria-valuetext",
      t(
        `${Math.floor(at.current)} soniya, “${tokens[word.word]?.text}”`,
        `${Math.floor(at.current)} seconds, “${tokens[word.word]?.text}”`,
      ),
    );
  };

  useEffect(
    () =>
      subscribe(({ time, active }) => {
        at.current = time;
        if (head.current) {
          head.current.style.transform = `translateX(${percent(time)})`;
          head.current.style.opacity = active ? "1" : "0";
        }
        const text = `${formatClock(active ? time : 0)} / ${formatClock(to)}`;
        if (clock.current && clock.current.textContent !== text) {
          clock.current.textContent = text;
          describe();
        }
      }),
    // The subscription lasts as long as the clock; what it reads is stable with it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [subscribe, lang],
  );

  function seekAt(clientX: number) {
    const box = track.current!.getBoundingClientRect();
    replay.seek(from + ((clientX - box.left) / box.width) * length);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const i = current(at.current);
    const next = {
      ArrowRight: i + 1,
      ArrowUp: i + 1,
      ArrowLeft: i - 1,
      ArrowDown: i - 1,
      Home: 0,
      End: timed.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const word = timed[Math.min(Math.max(next, 0), timed.length - 1)];
    replay.seek(word.start);
    describe();
  }

  const speeds = replay.sound ? [1, 0.75] : [1, 2];
  const speed = `${lang === "uz" ? String(replay.rate).replace(".", ",") : replay.rate}x`;

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <button
        type="button"
        onClick={replay.playing ? replay.pause : replay.play}
        aria-label={replay.playing ? t("To‘xtatish", "Stop") : t("O‘qishni ko‘rish", "Watch it")}
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-pen bg-ink text-paper hover:bg-ink-hover"
      >
        {replay.playing ? (
          <PauseIcon aria-hidden className="size-5" />
        ) : (
          <Play aria-hidden className="size-5 translate-x-px" />
        )}
      </button>
      <div
        ref={track}
        role="slider"
        tabIndex={0}
        aria-label={t("O‘qish ritmi", "Rhythm of the reading")}
        aria-valuemin={1}
        aria-valuemax={timed.length}
        aria-valuenow={1}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          seekAt(e.clientX);
        }}
        onPointerMove={(e) => e.buttons === 1 && seekAt(e.clientX)}
        className="relative h-11 min-w-0 flex-1 cursor-pointer touch-none rounded-mark"
      >
        {pauses.map((p) => {
          const after = timings[p.beforeWord];
          return (
            after && (
              <span
                key={p.beforeWord}
                data-bar="wait"
                className="absolute top-2.5 h-6 rounded-[2px] border border-marker-ink bg-marker"
                style={{
                  left: percent(after.start - p.seconds),
                  width: `${(p.seconds / length) * 100}%`,
                }}
              />
            )
          );
        })}
        {timed.map((w) => (
          <span
            key={w.word}
            data-bar="word"
            className="absolute top-[18px] h-2 rounded-[1px] bg-ink"
            style={{
              left: percent(w.start),
              width: `max(1px, calc(${((w.end - w.start) / length) * 100}% - 1px))`,
            }}
          />
        ))}
        {marks
          .filter((m) => m.kind !== "self-corrected")
          .map((m) => {
            // A skipped word has no time of its own: tick where the reading passed it.
            const time =
              timings[m.word] ?? timings.slice(m.word + 1).find((w): w is WordTiming => !!w);
            return (
              time && (
                <span
                  key={m.word}
                  data-bar="error"
                  className="absolute top-1 h-2.5 w-[3px] rounded-[1px] bg-pen"
                  style={{ left: percent(time.start) }}
                />
              )
            );
          })}
        <span
          ref={head}
          aria-hidden
          className="pointer-events-none absolute inset-y-1 left-0 w-full border-l-2 border-ink opacity-0"
        />
      </div>
      <span ref={clock} className="hidden shrink-0 text-small tabular-nums sm:inline" />
      <button
        type="button"
        onClick={() => replay.setRate(speeds[(speeds.indexOf(replay.rate) + 1) % 2])}
        aria-label={t(`Tezlik ${speed}`, `Speed ${speed}`)}
        className={cn(
          "h-11 min-w-11 shrink-0 cursor-pointer rounded-action border border-control px-1.5 text-small tabular-nums hover:bg-ink-wash",
          replay.rate !== 1 && "bg-ink-wash",
        )}
      >
        {speed}
      </button>
    </div>
  );
}
