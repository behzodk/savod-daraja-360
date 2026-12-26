import { useMemo, useState } from "react";

import { Dock } from "./Dock";
import { allTexts, offerTexts, type Offered } from "./offer";
import { Button } from "@/components/ui/button";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { builtinPassages } from "@/lib/content";
import { formatDate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { quizFor } from "@/lib/quiz";
import { tokenize } from "@/lib/score";
import type { Assessment, Draft, Grade, Passage, Space } from "@/lib/types";
import { storyFor } from "@/lib/story";

/** Step 1: what the child reads, and from where. */
export function TextStep({
  space,
  name,
  grade,
  own,
  assessments,
  chosen,
  setup,
  onSetup,
  record,
  onRecord,
  onNext,
}: {
  space: Space;
  name: string;
  grade: Grade;
  own: Passage[];
  assessments: Assessment[];
  /** The text already in the session, if any. */
  chosen: Passage | null;
  setup: Draft["setup"];
  onSetup: (setup: Draft["setup"]) => void;
  record: boolean;
  onRecord: (record: boolean) => void;
  onNext: (passage: Passage) => void;
}) {
  const t = useT();
  const { lang } = useLang();
  const offered = useMemo(
    () => offerTexts(grade, own, builtinPassages, assessments),
    [grade, own, assessments],
  );
  const all = useMemo(() => allTexts(own, builtinPassages, assessments), [own, assessments]);
  const [level, setLevel] = useState<Grade | null>(chosen?.grade ?? null);
  const [id, setId] = useState(chosen?.id ?? offered[0]?.passage.id ?? "");

  // Keep recommendations first without hiding quizzes behind teacher-created texts.
  const list: Offered[] = level
    ? all.filter((o) => o.passage.grade === level)
    : [
        ...offered,
        ...all.filter(
          (o) =>
            o.passage.grade === grade && !offered.some((item) => item.passage.id === o.passage.id),
        ),
      ];
  const passage =
    all.find((o) => o.passage.id === id)?.passage ?? (chosen?.id === id ? chosen : undefined);

  const row = "flex min-h-12 cursor-pointer items-start gap-3 py-3";
  return (
    <>
      <div className="mx-auto w-full max-w-[60rem] px-4 sm:px-6">
        <div className="class-reading rounded-[22px] px-5 py-6 sm:px-8 sm:py-8">
          <h1 className="font-reading text-2xl sm:text-3xl font-bold break-words">
            {t("Qaysi hikoyani o‘qiymiz?", "Which story shall we read?")}
          </h1>
          <p className="mt-2">
            {t(`${name}, o‘zingga yoqqan hikoyani tanla.`, `${name}, pick a story you like.`)}
          </p>
        </div>
        <div className="mt-4 grid gap-4">
          <div>
            <div className="mb-4 grid grid-cols-4 gap-2">
              {([1, 2, 3, 4] as const).map((g) => (
                <Button
                  key={g}
                  className="max-sm:px-1 max-sm:text-small"
                  variant={passage?.grade === g ? "primary" : "secondary"}
                  aria-pressed={passage?.grade === g}
                  onClick={() => {
                    setLevel(g);
                    setId(all.find((o) => o.passage.grade === g)!.passage.id);
                  }}
                >
                  {t(`${g}-sinf`, `Grade ${g}`)}
                </Button>
              ))}
            </div>
            <RadioGroup
              value={id}
              onValueChange={setId}
              aria-label={t("Matn", "Text")}
              className="story-list gap-4 sm:grid-cols-3"
            >
              {list.map(({ passage: p, readAt, easier }) => {
                const words = tokenize(p.body);
                return (
                  <div key={p.id}>
                    <label className="story-choice">
                      <RadioGroupItem className="absolute top-3 right-3 z-10" value={p.id} />
                      <span aria-hidden className="story-picture">
                        {storyFor(p)?.picture ?? "📚"}
                      </span>
                      <span className="min-w-0 p-3 sm:p-4">
                        <span lang="uz" className="block font-reading font-bold mb-1 text-lg">
                          {p.title}
                        </span>
                        <span className="block text-small text-ink-soft">
                          {t(
                            `${p.grade}-sinf, ${words.length} so‘z`,
                            `Grade ${p.grade}, ${words.length} words`,
                          )}
                        </span>
                        {!quizFor(p).length && (
                          <span className="text-small">{t("O‘qituvchi bilan", "Teacher-led")}</span>
                        )}
                        {quizFor(p).length > 0 && (
                          <span className="text-small text-ink-soft">
                            {t(
                              `${p.questions.length} ta interaktiv savol`,
                              `${p.questions.length} interactive questions`,
                            )}
                          </span>
                        )}
                        {readAt && (
                          <span className="block text-small text-ink-soft">
                            {t(
                              `O‘qigan: ${formatDate(readAt, lang)}. Tanish matn natijani oshirib ko‘rsatishi mumkin.`,
                              `Read on ${formatDate(readAt, lang)}. A familiar text can raise the result.`,
                            )}
                          </span>
                        )}
                        {easier && (
                          <span className="block text-small">
                            {t(
                              "O‘tgan safar matn og‘irlik qildi, bu yengilroq.",
                              "Last time the text was too hard. This one is easier.",
                            )}
                          </span>
                        )}
                      </span>
                    </label>
                  </div>
                );
              })}
            </RadioGroup>
          </div>
          <details className="rounded-dock bg-paper px-4 py-1">
            <summary className="cursor-pointer py-3 font-medium">
              {t("O‘qituvchi uchun sozlamalar", "Teacher options")}
            </summary>
            <div className="mt-2 flex flex-wrap gap-x-6">
              {passage && (
                // A new tab, so the session stays open here.
                <Button variant="text" asChild>
                  <a
                    href={`/${space}/texts?text=${encodeURIComponent(passage.id)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Matnni chop etish", "Print the text")}
                  </a>
                </Button>
              )}
            </div>
            <p className="text-small text-ink-soft">
              {setup === "device"
                ? t(
                    "Bola ekrandan o‘qiydi. Yozuv shu qurilmada avtomatik tekshiriladi. Birinchi marta 48 MB yuklanadi.",
                    "The child reads on screen. This device checks the recording automatically. First download is 48 MB.",
                  )
                : t("Bola qog‘ozdan o‘qiydi.", "Reading from paper.")}
            </p>

            <fieldset>
              <legend className="font-[560]">
                {t("Bola qayerdan o‘qiydi?", "Where will the child read from?")}
              </legend>
              <RadioGroup
                value={setup}
                onValueChange={(value) => onSetup(value as Draft["setup"])}
                className="mt-1 gap-0"
              >
                <label className={row}>
                  <RadioGroupItem value="paper" />
                  <span>
                    <span className="block">{t("Qog‘ozdan", "From paper")}</span>
                    <span className="block text-small text-ink-soft">
                      {t(
                        "Siz shu ekranda xatolarni belgilab borasiz.",
                        "You mark errors on this screen as they read.",
                      )}
                    </span>
                  </span>
                </label>
                <label className={row}>
                  <RadioGroupItem value="device" />
                  <span>
                    <span className="block">{t("Shu ekrandan", "From this screen")}</span>
                    <span className="block text-small text-ink-soft">
                      {t(
                        "Yozuv avtomatik tekshiriladi.",
                        "The recording is checked automatically.",
                      )}
                    </span>
                  </span>
                </label>
              </RadioGroup>
            </fieldset>
            {setup === "paper" && (
              <fieldset>
                <legend className="font-[560]">
                  {t("Ovozi yozib olinsinmi?", "Record the voice?")}
                </legend>
                <RadioGroup
                  value={record ? "yes" : "no"}
                  onValueChange={(value) => onRecord(value === "yes")}
                  className="mt-1 gap-0"
                >
                  <label className={row}>
                    <RadioGroupItem value="yes" />
                    <span>
                      <span className="block">{t("Yozib olish bilan", "With a recording")}</span>
                      <span className="block text-small">
                        {t(
                          "Qayta eshitib, belgilaringizni tekshirasiz. Tahlil qildirsangiz, qayerda to‘xtagani ham ko‘rinadi.",
                          "You can listen again and check your marks. If you have it analysed, you also see where the reading stopped.",
                        )}
                      </span>
                      <span className="block text-small text-ink-soft">
                        {t(
                          "Tahlil qilishni so‘ramasangiz, yozuv shu sahifadan tashqariga chiqmaydi. Sahifa yopilganda u yo‘qoladi.",
                          "The recording stays in this page unless you ask to analyse it. It is gone when the page closes.",
                        )}
                      </span>
                    </span>
                  </label>
                  <label className={row}>
                    <RadioGroupItem value="no" />
                    <span>
                      <span className="block">{t("Yozuvsiz", "Without a recording")}</span>
                      <span className="block text-small text-ink-soft">
                        {t("Faqat o‘zingiz belgilaysiz.", "Only your own marks.")}
                      </span>
                    </span>
                  </label>
                </RadioGroup>
              </fieldset>
            )}
          </details>
        </div>
      </div>
      <Dock className="sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <strong lang="uz" className="hidden sm:block">
          {passage?.title}
        </strong>
        <Button size="large" disabled={!passage} onClick={() => passage && onNext(passage)}>
          {t("O‘qishga o‘tish", "Go to reading")}
        </Button>
      </Dock>
    </>
  );
}
