/** One proposal at a time: what was heard, its sound, and the teacher's yes or no. */
import { Volume2, X } from "lucide-react";
import type { Ref } from "react";

import { splitSaid } from "@/components/passage/letters";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { ProposedMark } from "@/lib/types";

export function Review({
  index,
  total,
  text,
  proposal,
  wait,
  onEdit,
  onYes,
  onNo,
  onHear,
  onClose,
  yesRef,
}: {
  /** From 1. */
  index: number;
  total: number;
  /** The word as written. */
  text: string;
  proposal: ProposedMark;
  /** Seconds of silence before the word. */
  wait?: number;
  onEdit?: () => void;
  onYes: () => void;
  onNo: () => void;
  onHear?: () => void;
  onClose: () => void;
  yesRef?: Ref<HTMLButtonElement>;
}) {
  const t = useT();
  const { lang } = useLang();
  const skipped = proposal.kind === "skipped";
  const said = skipped ? undefined : proposal.said;
  const split = said ? splitSaid(text, said) : null;

  return (
    <section aria-label={t("Taklif", "Suggestion")} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <p className="shrink-0 rounded-pen border border-control bg-paper px-2.5 text-small tabular-nums">
          {index} / {total}
        </p>
        <p lang="uz" className="min-w-16 flex-1 font-reading text-lead leading-snug break-words">
          {split ? (
            <span className="flex flex-wrap items-baseline gap-x-3">
              <span>{text}</span>
              <span className="text-pencil">
                {said!.slice(0, split.shared.length)}
                <strong>{split.said}</strong>?
              </span>
            </span>
          ) : (
            text
          )}
        </p>
        {onHear && (
          <Button className="max-sm:order-last max-sm:w-full" onClick={onHear}>
            <Volume2 aria-hidden />
            {t("Shu joyni qayta eshitish", "Replay this part")}
          </Button>
        )}
        <Button variant="text" size="icon" aria-label={t("Yopish", "Close")} onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>
      <p className="text-small" role="status">
        {skipped
          ? t(
              `Yozuvda “${text}” eshitilmadi. Tashlab ketdimi?`,
              `“${text}” was not heard in the recording. Was it skipped?`,
            )
          : said
            ? t(
                `Yozuvda “${said}” eshitildi. Shundaymi?`,
                `The recording sounds like “${said}”. Is that right?`,
              )
            : t(
                "Yozuvda bu so‘z boshqacha eshitildi. Shundaymi?",
                "This word sounds different in the recording. Is that right?",
              )}
        {wait !== undefined &&
          " " +
            t(
              `Undan oldin ${formatNumber(wait, lang)} soniya to‘xtadi.`,
              `There was a ${formatNumber(wait, lang)} second stop before it.`,
            )}
      </p>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Button ref={yesRef} className="h-auto min-h-11 whitespace-normal" onClick={onYes}>
          {skipped ? t("Ha, tashlab ketdi", "Yes, skipped") : t("Ha, xato", "Yes, an error")}
        </Button>
        <Button variant="secondary" className="h-auto min-h-11 whitespace-normal" onClick={onNo}>
          {t("Yo‘q, to‘g‘ri o‘qidi", "No, read correctly")}
        </Button>
        {onEdit && (
          <Button variant="text" onClick={onEdit}>
            {t("Tahrirlash", "Edit")}
          </Button>
        )}
      </div>
    </section>
  );
}
