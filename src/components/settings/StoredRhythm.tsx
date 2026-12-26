/** What is kept of a recording, shown with one that is: strokes, and no voice. */
import { MarkedPassage } from "@/components/MarkedPassage";
import { SAMPLE_RHYTHM_LABEL } from "@/lib/demo-data";
import { useT } from "@/lib/i18n";
import { useClasses, useLatestAssessments } from "@/lib/queries";
import { tokenize } from "@/lib/score";
import { useSpace } from "@/lib/space";
import type { Assessment, Speech } from "@/lib/types";

const WORDS = 8;

/** A few words around the first stop, with their times counted from the first of them. */
function excerpt(reading: Assessment, speech: Speech): { body: string; speech: Speech } {
  const tokens = tokenize(reading.passage.body);
  const from = Math.max(0, (speech.pauses[0]?.beforeWord ?? 0) - 3);
  const to = from + WORDS;
  return {
    body: tokens
      .slice(from, to)
      .map((w) => `${w.before}${w.text}${w.after}`)
      .join(" "),
    speech: {
      model: speech.model,
      timings: speech.timings.slice(from, to),
      pauses: speech.pauses
        .filter((p) => p.beforeWord >= from && p.beforeWord < to)
        .map((p) => ({ ...p, beforeWord: p.beforeWord - from })),
      repeats: speech.repeats
        .filter((r) => r.word >= from && r.word < to)
        .map((r) => ({ ...r, word: r.word - from })),
    },
  };
}

export function StoredRhythm() {
  const t = useT();
  const space = useSpace();
  const cls = useClasses().data?.[0];
  const latest = useLatestAssessments(cls?.id).data;
  // The newest timed reading. Without one there is nothing kept, and nothing to show.
  const reading = latest
    ?.filter((a) => a.speech)
    .sort((a, b) => b.assessedAt.localeCompare(a.assessedAt))[0];
  const kept = reading && excerpt(reading, reading.speech!);

  return (
    <figure className="w-full">
      {kept && (
        <div className="rounded-sheet border border-cover-deep bg-paper p-3">
          <MarkedPassage
            body={kept.body}
            mode="view"
            marks={[]}
            lastWord={null}
            lens="rhythm"
            speech={kept.speech}
          />
          <p className="mt-2 text-small text-ink-soft">
            {t("5 ta tayoqcha = 1 soniya", "5 strokes = 1 second")}
          </p>
        </div>
      )}
      <figcaption className="mt-2">
        {t(
          "Mana shu saqlanadi: so‘zlarning vaqti. Ovozning o‘zi saqlanmaydi.",
          "This is what is kept: the timing of words. The voice itself is not.",
        )}
      </figcaption>
      {space === "demo" && (
        <div className="mt-2 flex flex-col gap-1 text-small text-ink-soft">
          {kept && <p>{t(...SAMPLE_RHYTHM_LABEL)}</p>}
          <p>
            {t(
              "Namuna sinfda yozuvni tahlil qilish ishlamaydi: ovoz hech qayerga yuborilmaydi.",
              "Analysing the recording is not available in the sample class: no audio is sent anywhere.",
            )}
          </p>
        </div>
      )}
    </figure>
  );
}
