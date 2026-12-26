/** What changed between two readings, as far as it can honestly be said. */
import { useState } from "react";

import { changes, implausible, rhythmOf } from "./changes";
import { Race } from "./Race";
import { MarkedPassage } from "@/components/MarkedPassage";
import { Legend } from "@/components/passage/Legend";
import { PageThumb } from "@/components/passage/PageThumb";
import { verdict } from "@/components/record/record";
import { Button } from "@/components/ui/button";
import { SAMPLE_RHYTHM_LABEL } from "@/lib/demo-data";
import { formatDate, formatNumber, formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { score } from "@/lib/score";
import { useSpace } from "@/lib/space";
import type { Assessment, MissedWord } from "@/lib/types";

export function Compare({ earlier, later }: { earlier: Assessment; later: Assessment }) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const [which, setWhich] = useState<0 | 1>(1);
  const [pointed, setPointed] = useState<number | null>(null);
  const pair = [earlier, later];
  const date = (a: Assessment) => formatDate(a.assessedAt, lang, { short: true });
  const names = [t("Oldin", "Earlier"), t("Keyin", "Later")];

  if (earlier.passage.body !== later.passage.body) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:gap-8">
        {pair.map((a, i) => {
          const rate = verdict(score(a)).wcpm;
          return (
            <figure key={a.id} className="flex flex-col gap-2">
              <figcaption>
                <span className="text-small text-ink-soft">
                  {names[i]}, {date(a)}
                </span>
                <span lang="uz" className="block font-[620]">
                  {a.passage.title}
                </span>
              </figcaption>
              <div className="max-w-40">
                <PageThumb observation={a} />
              </div>
              <p className="type-heading tabular-nums">
                {rate === null
                  ? t("Sur’at o‘lchanmagan", "Pace not measured")
                  : t(`${formatRate(rate)} so‘z/daq.`, `${formatRate(rate)} words/min`)}
              </p>
            </figure>
          );
        })}
        <p className="col-span-2 text-small text-ink-soft">
          {t(
            "Matnlar har xil, so‘zma-so‘z solishtirib bo‘lmaydi.",
            "The texts differ, so they cannot be compared word by word.",
          )}
        </p>
      </div>
    );
  }

  const rhythms = [rhythmOf(earlier), rhythmOf(later)];
  const race = rhythms[0] && rhythms[1];
  const [a, b] = pair.map((x) => score(x));
  const seconds = [a, b].map((s) => formatNumber(s.time.used, lang));
  const result = [
    t(
      `Oldin ${seconds[0]} soniya, keyin ${seconds[1]} soniya.`,
      `${seconds[0]} seconds the first time, ${seconds[1]} the second.`,
    ),
    // Times of readings that went unequally far are not to be read side by side.
    a.wordsRead !== b.wordsRead &&
      t(
        `Oldin ${a.wordsRead} ta, keyin ${b.wordsRead} ta so‘z o‘qilgan.`,
        `${a.wordsRead} words were read the first time, ${b.wordsRead} the second.`,
      ),
  ]
    .filter(Boolean)
    .join(" ");

  const found = changes(earlier, later);
  const lists: [string, MissedWord[], 0 | 1][] = [
    [t("Endi belgisiz", "Not marked this time"), found.gone, 0],
    [t("Hali qiyin", "Still hard"), found.still, 1],
    [t("Faqat bu safar", "Only this time"), found.only, 1],
  ];
  const shown = pair[which];
  const unsure = pair.some(implausible);

  return (
    <div>
      {race ? (
        <Race
          body={later.passage.body}
          earlier={rhythms[0]!}
          later={rhythms[1]!}
          result={result}
          pointed={pointed}
        />
      ) : (
        <>
          <div
            role="group"
            aria-label={t("Qaysi o‘qish", "Which reading")}
            className="mb-4 inline-flex gap-1 rounded-action bg-leaf p-1"
          >
            {pair.map((x, i) => (
              <Button
                key={x.id}
                variant={which === i ? "primary" : "text"}
                aria-pressed={which === i}
                onClick={() => {
                  setWhich(i as 0 | 1);
                  setPointed(null);
                }}
                className="min-w-32 px-3"
              >
                {names[i]}, {date(x)}
              </Button>
            ))}
          </div>
          {/* The words stay where they are; only the pen marks are drawn anew. */}
          <div key={which} className="[&_[data-mark]>span:nth-child(2)]:animate-pen">
            <MarkedPassage
              body={shown.passage.body}
              mode="view"
              marks={shown.marks}
              lastWord={shown.lastWord ?? -1}
              pointAt={pointed === null ? null : [pointed]}
            />
          </div>
          <div className="mt-4">
            <Legend lens="words" marks={[...earlier.marks, ...later.marks]} />
          </div>
          {(!!rhythms[0] || !!rhythms[1]) && !unsure && (
            <p className="mt-3 text-small text-ink-soft">
              {t(
                "Ritmni solishtirish uchun ikkala o‘qish ham yozilgan bo‘lishi kerak.",
                "Both readings need a recording to compare rhythm.",
              )}
            </p>
          )}
        </>
      )}

      {unsure && (
        <p className="mt-3 text-small">
          {t(
            "Bir o‘qishning vaqti ishonchli emas: belgisiz so‘z to‘g‘ri o‘qilgan degani emas.",
            "The time of one reading is not reliable: an unmarked word does not mean it was read.",
          )}
        </p>
      )}

      {lists.some(([, words]) => words.length > 0) ? (
        <div className="mt-5 grid gap-5 border-t border-rule pt-4 sm:grid-cols-3">
          {lists.map(
            ([title, words, reading]) =>
              words.length > 0 && (
                <section key={title}>
                  <h3 className="text-small text-ink-soft">
                    {title}: <span className="tabular-nums">{words.length}</span>
                  </h3>
                  <ul lang="uz" className="mt-1 flex flex-wrap gap-1.5 font-reading text-lead">
                    {words.map((m) => (
                      <li key={m.word}>
                        <button
                          type="button"
                          aria-pressed={pointed === m.word}
                          onClick={() => {
                            setPointed(pointed === m.word ? null : m.word);
                            setWhich(reading);
                          }}
                          className="min-h-11 cursor-pointer rounded-pen border border-control px-3 hover:bg-ink-wash aria-pressed:bg-ink aria-pressed:text-paper"
                        >
                          {m.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ),
          )}
        </div>
      ) : (
        <p className="mt-4 text-small text-ink-soft">
          {t("Ikkala o‘qishda ham belgilangan so‘z yo‘q.", "No word is marked in either reading.")}
        </p>
      )}

      <div className="mt-4 text-small text-ink-soft">
        <p>
          {t(
            "Bu matn tanish edi, shuning uchun natija biroz yuqoriroq chiqishi mumkin.",
            "The text was familiar, which can raise the result a little.",
          )}
        </p>
        {race && space === "demo" && <p>{SAMPLE_RHYTHM_LABEL[lang === "uz" ? 0 : 1]}</p>}
      </div>
    </div>
  );
}
