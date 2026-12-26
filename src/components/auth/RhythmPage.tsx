/**
 * Beside the form on a wide screen: one real analysis, at rest until asked. Loaded on demand,
 * so the form never waits for the test recording.
 */
import { useEffect, useRef } from "react";

import { MarkedPassage } from "@/components/MarkedPassage";
import { paint } from "@/components/passage/paint";
import { RhythmBar } from "@/components/passage/RhythmBar";
import { prefersReducedMotion } from "@/components/passage/useFlip";
import { useReplay } from "@/components/passage/useReplay";
import { useT } from "@/lib/i18n";
import { tokenize } from "@/lib/score";
import { TEST_PASSAGE, testReading } from "@/lib/test-reading";

const { speech } = testReading("hesitant");
const tokens = tokenize(TEST_PASSAGE.body);
const NO_MARKS: never[] = [];

export default function RhythmPage() {
  const t = useT();
  const page = useRef<HTMLDivElement>(null);
  const replay = useReplay({ timings: speech?.timings ?? [], pauses: speech?.pauses ?? [] });
  const { subscribe } = replay;
  useEffect(
    () => subscribe((state) => page.current && paint(page.current, state, prefersReducedMotion())),
    [subscribe],
  );
  if (!speech) return null;

  return (
    <figure>
      <div ref={page} className="rounded-sheet border border-cover-deep bg-paper p-6">
        <div className="mb-4 border-b border-rule pb-3">
          <RhythmBar
            replay={replay}
            timings={speech.timings}
            pauses={speech.pauses}
            marks={NO_MARKS}
            tokens={tokens}
          />
        </div>
        <MarkedPassage
          body={TEST_PASSAGE.body}
          mode="view"
          marks={NO_MARKS}
          lastWord={null}
          lens="rhythm"
          speech={speech}
        />
      </div>
      <figcaption className="mt-2 text-small">
        {t(
          "Bu sinov yozuvi: matnni bola emas, kompyuter ovozi o‘qigan. Tahlil haqiqiy, natija qo‘lda yozilmagan.",
          "A test recording: the reader is a computer voice, not a child. The analysis is real; no result was typed in.",
        )}
      </figcaption>
    </figure>
  );
}
