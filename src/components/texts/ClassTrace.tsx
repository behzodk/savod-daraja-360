/** The open text, with two things that can be laid over it: the class, and the long words. */
import { useState } from "react";

import { classTrace, isLong } from "./class-trace";
import { useT } from "@/lib/i18n";
import { useClasses, useLatestAssessments, useStudents } from "@/lib/queries";
import { tokenize, type Token } from "@/lib/score";
import type { Passage } from "@/lib/types";
import { cn } from "@/lib/utils";

/** More dots than this would be wider than the word. */
const DOTS = 8;

const TOGGLE =
  "min-h-11 cursor-pointer rounded-pen border border-control px-4 py-1.5 text-left text-small aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper";

/** Give it `key={text.id}`: another text starts with everything off. */
export function ClassTrace({ text }: { text: Passage }) {
  const t = useT();
  const classes = useClasses().data ?? [];
  const [chosen, setChosen] = useState<string>();
  const cls =
    classes.find((c) => c.id === chosen) ??
    classes.find((c) => c.grade === text.grade) ??
    classes[0];
  const students = useStudents(cls?.id).data;
  const latest = useLatestAssessments(cls?.id).data;
  const trace = students && latest ? classTrace(text, students, latest) : null;
  const [laid, setLaid] = useState(false);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const shown = laid ? trace : null;

  const tokens = tokenize(text.body);
  const paragraphs: { token: Token; i: number }[][] = [];
  tokens.forEach((token, i) => (paragraphs[token.paragraph] ??= []).push({ token, i }));

  function word({ token, i }: { token: Token; i: number }) {
    const names = shown?.words.get(i);
    const body = (
      <span className={cn(long && isLong(token.text) && "font-bold")}>{token.text}</span>
    );
    return (
      <span key={i} className="inline-block">
        {token.before}
        {names ? (
          <button
            type="button"
            aria-expanded={open === i}
            aria-label={`${token.text}: ${names.join(", ")}`}
            onClick={() => setOpen(open === i ? null : i)}
            className={cn(
              "relative -mx-0.5 cursor-pointer rounded-mark px-0.5 leading-[1.3] [word-spacing:inherit]",
              open === i && "bg-ink-wash outline-2 outline-ink",
            )}
          >
            <span
              aria-hidden
              className="absolute bottom-[calc(100%-0.1em)] left-1/2 flex -translate-x-1/2 items-center gap-[3px]"
            >
              {names.slice(0, DOTS).map((name, n) => (
                <span key={n} data-dot className="size-[7px] rounded-pen bg-pen" title={name} />
              ))}
              {names.length > DOTS && (
                <span className="font-sans text-said text-pen">+{names.length - DOTS}</span>
              )}
            </span>
            {body}
          </button>
        ) : (
          body
        )}
        {token.after}
      </span>
    );
  }

  const openNames = open === null ? undefined : shown?.words.get(open);

  return (
    <div onKeyDown={(e) => e.key === "Escape" && setOpen(null)}>
      <div className="flex flex-wrap items-center gap-2">
        {trace && (
          <button
            type="button"
            aria-pressed={laid}
            onClick={() => {
              setLaid(!laid);
              setOpen(null);
            }}
            className={TOGGLE}
          >
            {t("Sinf shu matnda qayerda qoqildi?", "Where did the class stumble in this text?")}
          </button>
        )}
        <button type="button" aria-pressed={long} onClick={() => setLong(!long)} className={TOGGLE}>
          {t("Uzun so‘zlar", "Long words")}
        </button>
        {classes.length > 1 && (
          <select
            aria-label={t("Qaysi sinf?", "Which class?")}
            value={cls?.id}
            onChange={(e) => {
              setChosen(e.target.value);
              setOpen(null);
            }}
            className="min-h-11 rounded-field border border-control bg-paper px-2 text-small"
          >
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {t(`${c.name} sinf`, `Class ${c.name}`)}
              </option>
            ))}
          </select>
        )}
      </div>
      {shown && (
        <p className="mt-2 flex items-center gap-2 text-small text-ink-soft">
          <span aria-hidden className="size-[7px] shrink-0 rounded-pen bg-pen" />
          {t(
            `${shown.pupils} o‘quvchining oxirgi o‘qishi bo‘yicha.`,
            `From the latest readings of ${shown.pupils} pupils.`,
          )}
        </p>
      )}
      <div
        lang="uz"
        className={cn(
          "mt-4 max-w-[58ch] font-reading text-reading break-words [word-spacing:0.12em]",
          // Room for the dots only while they are there.
          shown && "leading-[2]",
        )}
      >
        {paragraphs.filter(Boolean).map((words, p) => (
          <p key={p} className="mt-3 first:mt-0">
            {words.flatMap((w, n) => (n ? [" ", word(w)] : [word(w)]))}
          </p>
        ))}
      </div>
      <p
        role="status"
        className="sticky bottom-0 mt-2 rounded-field bg-leaf px-3 py-2 empty:hidden"
      >
        {openNames && `“${tokens[open!].text}”: ${openNames.join(", ")}`}
      </p>
    </div>
  );
}
