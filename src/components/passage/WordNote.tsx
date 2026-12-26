/** Everything known about one word, in sentences. A card under it; on a phone a bottom sheet. */
import { Volume2, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { splitSaid, strokeCount } from "./letters";
import { Strokes } from "./Strokes";
import { markName } from "@/components/marks";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Token } from "@/lib/score";
import type { Mark, ProposedMark, Speech } from "@/lib/types";

export function WordNote({
  word,
  tokens,
  mark,
  proposal,
  speech,
  onHear,
  onClose,
}: {
  word: number;
  tokens: Token[];
  mark?: Mark;
  proposal?: ProposedMark;
  speech?: Speech;
  onHear?: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const { lang } = useLang();
  const box = useRef<HTMLDivElement>(null);
  const text = tokens[word].text;
  const time = speech?.timings[word];
  const wait = speech?.pauses.find((p) => p.beforeWord === word);
  const repeats = speech?.repeats.filter((r) => r.word === word) ?? [];
  const said = mark?.said ?? proposal?.said;
  const split = said ? splitSaid(text, said) : null;
  const num = (value: number) => formatNumber(value, lang);

  const facts: string[] = [];
  if (time) {
    const s = num(time.end - time.start);
    facts.push(t(`Bu so‘zga ${s} soniya ketdi.`, `This word took ${s} seconds.`));
  }
  if (wait) {
    const s = num(wait.seconds);
    facts.push(t(`Undan oldin ${s} soniya to‘xtadi.`, `There was a ${s} second stop before it.`));
  }
  if (mark?.said) facts.push(t(`“${mark.said}” deb o‘qidi.`, `Read as “${mark.said}”.`));
  else if (mark) facts.push(`${capital(markName(mark.kind, t))}.`);
  for (const repeat of repeats) {
    facts.push(
      repeat.said.endsWith("-")
        ? t(
            `“${repeat.said}” deb boshlab, qaytadan o‘qidi.`,
            `Started “${repeat.said}”, then began again.`,
          )
        : t("Bu so‘zni ikki marta aytdi.", "Said this word twice."),
    );
  }
  if (proposal) {
    facts.push(
      proposal.said
        ? t(
            `Yozuvda “${proposal.said}” eshitildi. Siz tasdiqlamaguncha hisoblanmaydi.`,
            `The recording sounds like “${proposal.said}”. It does not count until you confirm it.`,
          )
        : t(
            "Yozuvda bu so‘z eshitilmadi. Siz tasdiqlamaguncha hisoblanmaydi.",
            "This word was not heard in the recording. It does not count until you confirm it.",
          ),
    );
  }
  if (!mark && !proposal && !wait && repeats.length === 0) {
    facts.push(t("Bu so‘zda belgi yo‘q.", "There is no mark on this word."));
  }
  if (speech && !time) {
    facts.push(t("Bu so‘zning vaqti aniqlanmadi.", "The time of this word is not known."));
  }

  useEffect(() => box.current?.focus({ preventScroll: true }), [word]);

  return (
    <div
      ref={box}
      role="dialog"
      aria-label={text}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onClose();
      }}
      className="rounded-action border border-control bg-paper p-4 text-left font-sans shadow-over max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-40 max-sm:max-h-[40dvh] max-sm:overflow-y-auto max-sm:rounded-b-none max-sm:rounded-t-dock max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:w-80"
    >
      <div className="flex items-start justify-between gap-2">
        <p lang="uz" className="font-reading text-[1.75rem] leading-snug">
          {/* The shared start is one string in one font, so what differs begins in line. */}
          {split ? (
            <>
              <span className="block">
                {split.shared}
                <span>{split.expected}</span>
              </span>
              <span className={mark ? "block text-pen" : "block text-pencil"}>
                <span className="font-reading">{said!.slice(0, split.shared.length)}</span>
                <strong>{split.said}</strong>
                {!mark && "?"}
              </span>
            </>
          ) : (
            text
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="-mt-1.5 -mr-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-action hover:bg-ink-wash"
        >
          <X aria-hidden className="size-5" />
          <span className="sr-only">{t("Yopish", "Close")}</span>
        </button>
      </div>
      {time && (
        <div className="mt-2">
          <Strokes count={strokeCount(time.end - time.start)} />
        </div>
      )}
      {facts.map((fact) => (
        <p key={fact} className="mt-2 text-small">
          {fact}
        </p>
      ))}
      {onHear && (
        <Button variant="secondary" className="mt-3" onClick={onHear}>
          <Volume2 aria-hidden />
          {t("Eshitish", "Hear it")}
        </Button>
      )}
    </div>
  );
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
