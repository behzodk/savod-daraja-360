import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import {
  confirmed,
  HEARING,
  observationOf,
  paceOf,
  READINGS,
  WORDS,
  type Hearing,
} from "./reading";
import { findingTitle } from "@/components/finding-copy";
import { MarkedPassage } from "@/components/MarkedPassage";
import { differing } from "@/components/passage/letters";
import { PageThumb } from "@/components/passage/PageThumb";
import { formatRate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import { score } from "@/lib/score";
import { TEST_PASSAGE } from "@/lib/test-reading";
import { cn } from "@/lib/utils";

const PIRLS = "https://pirls2021.org/wp-content/uploads/2022/files/1-3_achievement-results-2.pdf";

export const EMAIL = "info@savod360.uz";

/** Two readings, one speed: the two pages of one open exercise book. */
export function SamePace() {
  const t = useT();
  const { lang } = useLang();
  const { perfect, errors } = READINGS;
  const paces = [paceOf(perfect), paceOf(errors)];
  if (paces[0] === null || paces[1] === null) return null;
  const [a, b] = [formatRate(paces[0]), formatRate(paces[1])];
  const n = errors.marks.length;

  const page = (rate: string, which: typeof perfect, note: string) => (
    <figure className="flex min-w-0 flex-col p-4 sm:p-8">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-[clamp(4.5rem,3rem+7vw,9rem)] leading-[0.9] font-[680] tracking-[-0.04em] tabular-nums">
          {rate}
        </span>
        <span className="type-heading">{t("so‘z bir daqiqada", "words a minute")}</span>
      </p>
      <MarkedPassage
        body={TEST_PASSAGE.body}
        mode="view"
        marks={[]}
        proposed={which.marks}
        lastWord={null}
        className="mt-6 text-[1.25rem] sm:text-[1.375rem]"
      />
      <figcaption
        className={cn(
          "mt-6 border-t border-rule pt-3 text-lead",
          which.marks.length > 0 && "font-[620]",
        )}
      >
        {note}
        {which.marks.length > 0 && (
          // The pencil above the words is drawn, not spoken.
          <span className="sr-only">
            {": "}
            {which.marks.map((m) => `${WORDS[m.word]} ${m.said ?? ""}`).join(", ")}
          </span>
        )}
      </figcaption>
    </figure>
  );

  return (
    <section>
      <h2 className="type-display max-w-[18ch]">
        {t(
          "Tezligi deyarli bir xil. O‘qishi esa boshqa.",
          "Almost the same speed. Not the same reading.",
        )}
      </h2>
      <p className="mt-6 max-w-[58ch] text-lead">
        {t(
          `Birinchisi bir daqiqada ${a}, ikkinchisi ${b} so‘z sur’atida o‘qildi. Faqat tezlik yozilsa, ikkinchisidagi ${n} ta farq ko‘rinmay qoladi.`,
          `One was read at ${a} words a minute, the other at ${b}. If only speed is written down, the ${n} differences in the second stay hidden.`,
        )}
      </p>
      <div className="mt-10 grid divide-y divide-cover-deep rounded-sheet border border-cover-deep md:grid-cols-2 md:divide-x md:divide-y-0">
        {page(a, perfect, t("Mos kelmagan so‘z topilmadi", "The program found no mismatches"))}
        {page(
          b,
          errors,
          lang === "uz"
            ? `${n} ta joyni dastur qalamda ko‘rsatdi`
            : `${n} places the program pencilled in`,
        )}
      </div>
      <p className="mt-3 max-w-[70ch] text-small text-ink-soft">
        {t(
          "Ikkalasini ham kompyuter ovozi o‘qigan. Qalam bilan yozilgani taklif, o‘qituvchi tasdiqlamaguncha hisoblanmaydi.",
          "Both were read by a computer voice. Pencil is a suggestion: nothing counts until a teacher confirms it.",
        )}
      </p>
    </section>
  );
}

/** A word with the letters that differ from the text set apart. */
function Differing({ word, written }: { word: string; written: string }) {
  const [start, wrong, end] = differing(written, word);
  return (
    <>
      {start}
      <strong className="text-pen">{wrong}</strong>
      {end}
    </>
  );
}

export function NotHeard() {
  const t = useT();
  const big =
    "block font-reading text-[clamp(2.25rem,1rem+4.5vw,4.5rem)] leading-tight whitespace-nowrap";
  const row = ({ written, said, wrote }: Hearing, missed: boolean) => (
    <li
      key={written}
      className="grid items-end gap-x-8 gap-y-2 border-t border-ink py-6 md:grid-cols-2 lg:grid-cols-[1fr_1fr_14rem]"
    >
      <p>
        <span className="text-small text-ink-soft">{t("Ovoz shunday dedi", "The voice said")}</span>
        <span lang="uz" className={cn(big, "text-ink")}>
          {missed ? <Differing word={said} written={written} /> : said}
        </span>
      </p>
      <p>
        <span className="text-small text-ink-soft">
          {t("Xizmat shunday yozdi", "The service wrote")}
        </span>
        <span lang="uz" className={cn(big, "text-pencil")}>
          {missed ? wrote : <Differing word={wrote} written={written} />}
        </span>
      </p>
      <p className="self-center type-insight md:col-span-2 lg:col-span-1">
        {missed
          ? t("Xato sezilmadi.", "The error was missed.")
          : t("To‘g‘ri o‘qilgan so‘z xato deb ko‘rsatildi.", "A correct word was flagged.")}
      </p>
    </li>
  );
  const [first] = HEARING.missed;

  return (
    <section>
      <h2 className="type-display max-w-[16ch]">
        {t("Dastur nimani eshitmaydi", "What the program does not hear")}
      </h2>
      {first && (
        <p className="mt-6 max-w-[58ch] text-lead">
          {t(
            `Sinovda “${first.written}” o‘rniga “${first.said}” deyildi. Xizmat uni “${first.wrote}” deb yozdi va xatoni sezmadi. Shuning uchun dastur taklif qiladi, siz tasdiqlaysiz.`,
            `In a test the reader said “${first.said}” instead of “${first.written}”. The service wrote “${first.wrote}” and missed the error. That is why the program suggests and you confirm.`,
          )}
        </p>
      )}
      <ul className="mt-10 border-b border-ink">
        {HEARING.missed.map((h) => row(h, true))}
        {HEARING.falseAlarms.map((h) => row(h, false))}
      </ul>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="type-heading">{t("Qanday ishlaydi", "How it works")}</h3>
          <p className="mt-2 max-w-[52ch]">
            {t(
              "Nutqni matnga aylantiruvchi xizmat (ElevenLabs Scribe) har bir so‘zni boshlangan va tugagan vaqti bilan qaytaradi. Savod360 ularni matn bilan solishtiradi: o‘zgargan yoki tushib qolgan so‘z qalamda taklif bo‘ladi, jimlik esa sariq bo‘shliq.",
              "A speech-to-text service (ElevenLabs Scribe) returns each word with the moment it starts and ends. Savod360 lines them up with the text: a changed or missing word becomes a pencil suggestion, a silence becomes a yellow gap.",
            )}
          </p>
        </div>
        <div>
          <h3 className="type-heading">{t("Kim hal qiladi", "Who decides")}</h3>
          <p className="mt-2 max-w-[52ch]">
            {t(
              "O‘qituvchi. Yozuv faqat o‘qituvchi ruxsat bersa yuboriladi. Ovoz saqlanmaydi, faqat so‘zlarning vaqti qoladi.",
              "The teacher. A recording is sent only if the teacher allows it. The audio is not kept, only the timing of words.",
            )}{" "}
            <Link to="/privacy" className="underline underline-offset-4">
              {t("Maxfiylik", "Privacy")}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

function Step({ n, text, children }: { n: number; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-4 border-t-2 border-ink pt-4">
      {/* The picture of a step cannot be used here. */}
      <div aria-hidden inert className="flex h-48 items-center overflow-hidden">
        {children}
      </div>
      <p className="max-w-[40ch]">
        <span className="mr-2 type-heading tabular-nums">{n}.</span>
        {text}
      </p>
    </li>
  );
}

export function ASession() {
  const t = useT();
  const { lang } = useLang();
  const { errors, hesitant } = READINGS;
  const marked = observationOf(errors, confirmed(errors.marks, allYes(errors.marks)));
  const result = score(marked);
  return (
    <section>
      <h2 className="type-title max-w-[24ch]">
        {t("Bitta bolani tinglash shunday o‘tadi", "What listening to one child looks like")}
      </h2>
      <ol className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        <Step
          n={1}
          text={t(
            "Matn tanlaysiz. 1-4-sinflar uchun tayyor matnlar bor, o‘zingiznikini ham qo‘shasiz.",
            "Choose a text. There are ready texts for grades 1 to 4, and you can add your own.",
          )}
        >
          <div className="w-32">
            <PageThumb observation={{ ...marked, marks: [], speech: undefined }} />
          </div>
        </Step>
        <Step
          n={2}
          text={t(
            "Bola ekrandan o‘qiydi. Ruxsat bersangiz, dastur yozuvni matn bilan solishtirib, farqlar va to‘xtashlarni belgilaydi.",
            "Record the child reading aloud. If you allow it, the program compares the recording with the text and marks differences and pauses.",
          )}
        >
          <div className="flex gap-3">
            <div className="w-32">
              <PageThumb observation={marked} />
            </div>
            <div className="w-32">
              <PageThumb observation={observationOf(hesitant)} />
            </div>
          </div>
        </Step>
        <Step
          n={3}
          text={t(
            "Bola hikoyaga oid savollarga javob beradi. Siz javoblarni va belgilangan so‘zlarni ko‘rib chiqasiz.",
            "The child takes a story quiz. Review the answers and the flagged words.",
          )}
        >
          <MarkedPassage
            body="Akmal maktabga ketayotganda daftarini uyda qoldirganini esladi. U tezda ortiga qaytdi."
            mode="view"
            lens="meaning"
            marks={[]}
            told={[1]}
            untold={[0]}
            lastWord={null}
            className="text-[1.0625rem]"
          />
        </Step>
        <Step
          n={4}
          text={t(
            "Xulosa, sababi va aynan shu bola qiynalgan so‘zlar bilan mashq chiqadi.",
            "You get a conclusion, the reason for it, and an activity using the words this child missed.",
          )}
        >
          <div className="w-full">
            <p className="type-insight">{findingTitle(result.reason, lang)}</p>
            <p lang="uz" className="mt-3 flex flex-wrap gap-2 font-reading">
              {result.missed.map((m) => (
                <span key={m.word} className="border-b-2 border-pen">
                  {m.text}
                </span>
              ))}
            </p>
          </div>
        </Step>
      </ol>
      <p className="mt-6 text-small text-ink-soft">
        {t(
          "Rasmlar kompyuter ovozining sinov yozuvidan; takliflarning hammasi tasdiqlangan deb olingan.",
          "The pictures come from test recordings of a computer voice, with every suggestion taken as confirmed.",
        )}
      </p>
    </section>
  );
}

const allYes = (marks: { word: number }[]) => Object.fromEntries(marks.map((m) => [m.word, true]));

export function WhyHere() {
  const t = useT();
  const { lang } = useLang();
  const study = (
    <a href={PIRLS} className="underline underline-offset-4">
      PIRLS 2021
    </a>
  );
  const unknown = [
    t(
      "Bolalar ovozida hali sinalmagan. Sinov yozuvlarini o‘zbekcha matnni o‘qiyotgan turkcha kompyuter ovozi o‘qigan.",
      "It has not yet been tested with children’s voices. The test recordings are a Turkish computer voice reading Uzbek.",
    ),
    t(
      "Xizmat xatoni o‘tkazib yuborishi yoki to‘g‘ri so‘zni noto‘g‘ri eshitishi mumkin.",
      "The service can miss an error or mishear a correct word.",
    ),
    t(
      "O‘zbek tilida bir daqiqada nechta so‘z o‘qish kerakligi bo‘yicha rasmiy me’yorni tasdiqlay olmadik, shuning uchun maqsadni siz qo‘yasiz.",
      "We could not verify an official words-per-minute norm for Uzbek, so the teacher sets the target.",
    ),
    t(
      "Xulosa qoidalari o‘zbek sinflarida hali sinovdan o‘tmagan.",
      "Our decision rules have not yet been validated in Uzbek classrooms.",
    ),
  ];
  return (
    <section className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h2 className="type-title max-w-[24ch]">
          {t("Nega aynan boshlang‘ich sinf", "Why the primary years")}
        </h2>
        <div className="mt-4 flex max-w-[52ch] flex-col gap-3 text-lead">
          {lang === "uz" ? (
            <p>
              {study} xalqaro tadqiqotida O‘zbekistonning 4-sinf o‘quvchilari o‘qish bo‘yicha
              o‘rtacha 437 ball oldi. Shkalaning markaziy nuqtasi 500 ball.
            </p>
          ) : (
            <p>
              In the {study} international study, grade 4 pupils in Uzbekistan averaged 437 points
              in reading. The centre point of the scale is 500.
            </p>
          )}
          <p>
            {t(
              "Bunday tadqiqot mamlakatni ko‘rsatadi, ertaga qaysi bolaga nima qilish kerakligini esa sinfdagi o‘qituvchi bilishi kerak.",
              "A study like that describes a country. Knowing what to do tomorrow, for which child, is the teacher’s job, and it needs a tool that fits into a lesson.",
            )}
          </p>
        </div>
      </div>
      <div className="lg:col-span-7">
        <h3 className="type-heading">{t("Hali bilmaganlarimiz", "What we do not know yet")}</h3>
        <ul className="mt-4">
          {unknown.map((item) => (
            <li key={item} className="max-w-[62ch] border-t border-rule py-3 text-lead">
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-4">
          {t(
            "Sinfingizda sinab ko‘rmoqchimisiz? Bu ishni o‘qituvchilar bilan birga qilmoqchimiz.",
            "Want to try it in your class, or help us test it? We want to do that work with teachers.",
          )}{" "}
          <a href={`mailto:${EMAIL}`} className="underline underline-offset-4">
            {EMAIL}
          </a>
        </p>
      </div>
    </section>
  );
}
