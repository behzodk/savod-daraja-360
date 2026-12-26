import { useEffect, useId, useRef, useState } from "react";

import { MarkedPassage } from "@/components/MarkedPassage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { eventSentences } from "@/lib/event-sentences";
import { useT } from "@/lib/i18n";
import { prefersReducedMotion } from "@/components/passage/useFlip";
import type { AnswerPoint, Passage } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface UnderstandStepProps {
  passage: Passage;
  retell: boolean[] | null;
  answers: (AnswerPoint | null)[];
  onRetell: (retell: boolean[] | null) => void;
  onAnswers: (answers: (AnswerPoint | null)[]) => void;
  heading?: "h1" | "h2";
}

/** Step 4: the child retells the story and answers the questions. */
export function UnderstandStep({
  passage,
  retell,
  answers,
  onRetell,
  onAnswers,
  heading: Heading = "h1",
}: UnderstandStepProps) {
  const t = useT();
  const Sub = Heading === "h1" ? "h2" : "h3";
  const events = passage.events.map((_, i) => retell?.[i] ?? false);
  const none = retell !== null && !events.some(Boolean);
  const all = passage.questions.map((_, i) => answers[i] ?? null);
  const [hidden, setHidden] = useState(false);
  const pageId = useId();
  // Which sentences carry each event; null for a text nobody has mapped, which stays plain.
  const map = eventSentences(passage);
  const sentencesWhere = (told: boolean) =>
    retell && map ? map.flatMap((own, i) => (events[i] === told ? own : [])) : [];
  const toldSentences = sentencesWhere(true);
  // The pinned page follows the event just ticked, so its colour is seen to arrive.
  const page = useRef<HTMLDivElement>(null);
  const before = useRef(events);
  const ticked = events.join();
  useEffect(() => {
    const fresh = events.findIndex((told, i) => told && !before.current[i]);
    before.current = events;
    const box = page.current;
    const sentence = box?.querySelector<HTMLElement>(`[data-sentence="${map?.[fresh]?.[0]}"]`);
    if (!box || !sentence) return;
    const top = sentence.getBoundingClientRect().top - box.getBoundingClientRect().top;
    box.scrollBy({
      top: top - box.clientHeight / 3,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
    // Only a change of ticks moves the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticked]);

  return (
    <div>
      <Heading className={Heading === "h1" ? "type-title" : "type-heading"}>
        {t("Endi bola aytib bersin", "Now let the child tell the story")}
      </Heading>
      <div className="mt-4 flex flex-col gap-8 lg:grid lg:grid-cols-2">
        <div className="sticky top-14 z-[5] -mb-4 bg-paper py-1 lg:top-20 lg:mb-0 lg:self-start lg:py-0">
          <Button
            variant="text"
            className="mb-1 lg:hidden"
            aria-expanded={!hidden}
            aria-controls={pageId}
            onClick={() => setHidden(!hidden)}
          >
            {hidden
              ? t("Matnni ko‘rsatish", "Show the text")
              : t("Matnni yashirish", "Hide the text")}
          </Button>
          <div
            ref={page}
            id={pageId}
            className={cn(
              "max-h-[34dvh] overflow-y-auto rounded-sheet border border-cover-deep bg-paper px-4 py-2 sm:px-5 lg:max-h-[calc(100dvh-15rem)] lg:py-4 [&_[data-sentence]]:transition-colors [&_[data-sentence]]:duration-300",
              hidden && "max-lg:hidden",
            )}
          >
            <MarkedPassage
              body={passage.body}
              mode="view"
              className="text-[1.25rem] sm:text-[1.375rem]"
              lens="meaning"
              marks={[]}
              lastWord={null}
              told={toldSentences}
              untold={sentencesWhere(false).filter((s) => !toldSentences.includes(s))}
            />
          </div>
          {map && (
            <p className="mt-2 text-small text-ink-soft max-lg:hidden">
              {t(
                "Belgilagan voqeangiz matnda yashil bo‘lib yonadi.",
                "Each event you tick lights up in the text in green.",
              )}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-8">
          <div>
            <p>
              {t(
                "Matnni yoping va so‘rang: “Hikoyada nima bo‘ldi? Boshidan aytib ber.”",
                "Cover the text and ask: “What happened in the story? Tell me from the beginning.”",
              )}
            </p>
            <p className="mt-2 text-small text-ink-soft">
              {t(
                "Aytgan voqealarini belgilang. O‘z so‘zi bilan aytsa ham bo‘ladi.",
                "Tick the events they mention. Their own words are fine.",
              )}
            </p>
            <ul className="mt-3 border-t">
              {events.map((told, i) => (
                <li key={i} className="border-b">
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
                    <Checkbox
                      checked={told}
                      onCheckedChange={(next) =>
                        onRetell(events.map((old, j) => (j === i ? next === true : old)))
                      }
                    />
                    <span lang="uz">{passage.events[i]}</span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant={none ? "primary" : "secondary"}
                aria-pressed={none}
                onClick={() => onRetell(events.map(() => false))}
              >
                {t("Hech birini aytmadi", "Told none of them")}
              </Button>
              <Button
                variant={retell === null ? "primary" : "secondary"}
                aria-pressed={retell === null}
                onClick={() => onRetell(null)}
              >
                {t("Hikoya so‘ralmadi", "I did not ask for a retelling")}
              </Button>
            </div>
          </div>

          {passage.questions.length > 0 && (
            <div>
              <Sub className="type-heading">{t("Savollar", "Questions")}</Sub>
              <ol className="mt-3 flex flex-col gap-5">
                {passage.questions.map((question, i) => (
                  <li key={i}>
                    <Question
                      number={i + 1}
                      ask={question.ask}
                      expected={question.answer}
                      value={all[i]}
                      onValue={(value) => onAnswers(all.map((old, j) => (j === i ? value : old)))}
                    />
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const POINTS: AnswerPoint[] = ["full", "partial", "no"];

/** Three answers and no default; pressing the chosen one again clears it. */
function Question({
  number,
  ask,
  expected,
  value,
  onValue,
}: {
  number: number;
  ask: string;
  expected: string;
  value: AnswerPoint | null;
  onValue: (value: AnswerPoint | null) => void;
}) {
  const t = useT();
  const id = useId();
  const labels: Record<AnswerPoint, string> = {
    full: t("To‘liq", "Full"),
    partial: t("Qisman", "Partly"),
    no: t("Yo‘q", "No"),
  };

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
    const from = buttons.indexOf(event.target as HTMLButtonElement);
    const to = (from + step + POINTS.length) % POINTS.length;
    onValue(POINTS[to]);
    buttons[to].focus();
  }

  return (
    <>
      <p id={`${id}-ask`} className="font-[560]">
        {number}. <span lang="uz">{ask}</span>
      </p>
      <p className="text-small text-ink-soft">
        {t("Kutilgan javob:", "Expected answer:")} <span lang="uz">{expected}</span>
      </p>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-ask`}
        onKeyDown={onKeyDown}
        className="mt-2 grid max-w-form grid-cols-3 gap-2"
      >
        {POINTS.map((point, i) => (
          <button
            key={point}
            type="button"
            role="radio"
            aria-checked={value === point}
            tabIndex={(value ? value === point : i === 0) ? 0 : -1}
            onClick={() => onValue(value === point ? null : point)}
            className={cn(
              "min-h-11 cursor-pointer rounded-action border px-2",
              value === point
                ? "border-ink bg-ink text-paper"
                : "border-control bg-paper hover:bg-ink-wash",
            )}
          >
            {labels[point]}
          </button>
        ))}
      </div>
    </>
  );
}
