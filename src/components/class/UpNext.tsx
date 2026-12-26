import { Link } from "@tanstack/react-router";
import { Mic, MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDate } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { useSpace } from "@/lib/space";
import type { UpNextEntry } from "@/lib/up-next";

export function ListenButton({
  studentId,
  name,
  children,
  variant,
  size,
  className,
}: {
  studentId: string;
  /** Said to screen readers when the visible label does not name the pupil. */
  name?: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
  size?: "normal" | "large";
  className?: string;
}) {
  const space = useSpace();
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <Link to="/$space/listen/$studentId" params={{ space, studentId }} aria-label={name}>
        {children}
      </Link>
    </Button>
  );
}

/** Who to listen to next, in as little room as it takes: the wall must start under it. */
export function UpNext({
  entries,
  dayOne,
  awayCount,
  dueAway,
  nextDate,
  onAway,
  onBringBack,
}: {
  entries: UpNextEntry[];
  dayOne: boolean;
  awayCount: number;
  /** Somebody is due, but away today. */
  dueAway: boolean;
  nextDate: Date | null;
  onAway: (id: string) => void;
  onBringBack: () => void;
}) {
  const t = useT();
  const space = useSpace();
  const [first, ...rest] = entries;
  const then = rest.slice(0, 4);

  return (
    <section
      aria-labelledby="up-next"
      className="class-reading rounded-[22px] px-5 py-5 sm:px-8 sm:py-6"
    >
      {!first ? (
        <>
          <h2 id="up-next" className="type-heading">
            {t("Navbatda", "Up next")}
          </h2>
          <p className="mt-1">
            {dueAway
              ? t(
                  "Navbati kelgan o‘quvchilar bugun yo‘q.",
                  "The pupils due for a turn are away today.",
                )
              : t("Hozircha hammasi tinglangan.", "Everyone has been heard for now.")}
            {nextDate &&
              ` ${t(
                `Keyingi navbat ${formatDate(nextDate, "uz")} kuni.`,
                `The next turn is on ${formatDate(nextDate, "en")}.`,
              )}`}
          </p>
          <p className="text-small text-ink-soft">
            {t(
              "Istalgan o‘quvchini ro‘yxatdan tanlab tinglashingiz mumkin.",
              "You can still choose any pupil from the list.",
            )}
          </p>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col items-start gap-3">
            <div className="min-w-0">
              <h2 id="up-next" className="font-bold text-xl sm:text-2xl leading-tight break-words">
                {dayOne
                  ? t(
                      `${first.student.name}dan boshlaymizmi?`,
                      `Shall we start with ${first.student.name}?`,
                    )
                  : t(
                      `Bugun ${first.student.name}ni tinglaysizmi?`,
                      `Listen to ${first.student.name} today?`,
                    )}
              </h2>
              {!dayOne && (
                <p className="order-last text-small text-ink-soft">
                  {first.days === null
                    ? t("Hali tinglanmagan", "Not heard yet")
                    : t(`${first.days} kun oldin tinglangan`, `Heard ${first.days} days ago`)}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <ListenButton
                studentId={first.student.id}
                name={t(`${first.student.name}ni tinglash`, `Listen to ${first.student.name}`)}
                className="bg-[#6142ca] hover:bg-[#482cae] shadow-[0_3px_0_#41248e] sm:px-6"
              >
                <Mic aria-hidden />
                {t("Tinglash", "Listen")}
              </ListenButton>
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t(`${first.student.name}: yana`, `More for ${first.student.name}`)}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-action hover:bg-ink-wash"
                >
                  <MoreHorizontal aria-hidden />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={() => onAway(first.student.id)}>
                    {t("Bugun yo‘q", "Away today")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
          {dayOne ? (
            <p className="max-w-[46ch] text-small">
              {t(
                "O‘quvchi matnni ovoz chiqarib o‘qiydi va savollarga javob beradi.",
                "The pupil reads aloud and answers questions about the story.",
              )}
            </p>
          ) : (
            then.length > 0 && (
              <p className="flex items-center gap-x-3 overflow-x-auto px-1 text-small whitespace-nowrap sm:flex-wrap">
                <span>{t("Keyin:", "Then:")}</span>
                {then.map(({ student }) => (
                  <Link
                    key={student.id}
                    to="/$space/listen/$studentId"
                    params={{ space, studentId: student.id }}
                    aria-label={t(`${student.name}ni tinglash`, `Listen to ${student.name}`)}
                    className="inline-flex min-h-11 shrink-0 items-center underline underline-offset-4"
                  >
                    {student.name}
                  </Link>
                ))}
              </p>
            )
          )}
        </div>
      )}
      {awayCount > 0 && (
        <p className="flex flex-wrap items-center gap-x-3 text-small">
          {t(`${awayCount} o‘quvchi bugun yo‘q.`, `Away today: ${awayCount}.`)}
          <Button variant="text" className="text-small" onClick={onBringBack}>
            {t("Qaytarish", "Bring back")}
          </Button>
        </p>
      )}
    </section>
  );
}
