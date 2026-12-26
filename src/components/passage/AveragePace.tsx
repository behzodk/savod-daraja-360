/** With no recording, the one honest thing about rhythm: the average, felt. */
import { Pause, Play } from "lucide-react";

import { strokeCount } from "./letters";
import { Strokes } from "./Strokes";
import type { Replay } from "./useReplay";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";

export function AveragePace({
  seconds,
  wordsRead,
  targetWcpm,
  replay,
}: {
  seconds: number;
  wordsRead: number;
  targetWcpm: number | null;
  replay: Replay;
}) {
  const t = useT();
  const { lang } = useLang();
  const row = (label: string, each: number) => (
    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[11rem_auto_1fr]">
      <dt className="text-small text-ink-soft max-sm:col-span-2">{label}</dt>
      <dd className="contents">
        <Strokes count={strokeCount(each)} />
        <span className="tabular-nums">
          {t(`${formatNumber(each, lang)} soniya`, `${formatNumber(each, lang)} seconds`)}
        </span>
      </dd>
    </div>
  );
  return (
    <div className="flex flex-col gap-3">
      <p className="text-small text-ink-soft">
        {t(
          "Yozuv yo‘q, shuning uchun to‘xtashlar o‘lchanmagan.",
          "There is no recording, so stops were not measured.",
        )}
      </p>
      <dl className="flex flex-col gap-2">
        {row(t("Bir so‘zga o‘rtacha", "Average per word"), seconds / wordsRead)}
        {targetWcpm ? row(t("Sizning maqsadingiz", "Your target"), 60 / targetWcpm) : null}
      </dl>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Button variant="secondary" onClick={replay.playing ? replay.pause : replay.play}>
          {replay.playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          {replay.playing ? t("To‘xtatish", "Stop") : t("Shu sur’atda ko‘rish", "See this pace")}
        </Button>
        {replay.playing && (
          <p className="text-small text-ink-soft">
            {t(
              "Bu o‘rtacha sur’at, haqiqiy ritm emas.",
              "This is the average pace, not the real rhythm.",
            )}
          </p>
        )}
      </div>
    </div>
  );
}
