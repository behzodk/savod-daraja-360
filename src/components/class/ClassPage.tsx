import { useNavigate } from "@tanstack/react-router";
import { UserPlus, LayoutGrid, List } from "lucide-react";
import { useEffect, useState } from "react";

import { AddPupils } from "./AddPupils";
import { useAway } from "./away";
import { classWords } from "./class-words";
import { ClassWords } from "./ClassWords";
import { DraftNotice } from "./DraftNotice";
import { focusName, FOCUSES } from "./focus";
import { GroupActivity } from "./GroupActivity";
import { PageWall } from "./PageWall";
import { Register } from "./Register";
import { registerRows } from "./pupils";
import { QueryStates } from "./States";
import { UpNext } from "./UpNext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { activities } from "@/lib/content";
import { useLang, useT } from "@/lib/i18n";
import { useLatestAssessments, useStudents } from "@/lib/queries";
import { practiceWords } from "@/lib/practice";
import { SAMPLE_RHYTHM_LABEL } from "@/lib/demo-data";
import { useSpace } from "@/lib/space";
import type { Assessment, Class, Focus, Student } from "@/lib/types";
import { dueAreAway, nextTurn, upNext } from "@/lib/up-next";

export function ClassPage({
  cls,
  classes,
  focus,
}: {
  cls: Class;
  classes: Class[];
  focus?: Focus;
}) {
  // Archived pupils too: their numbers are still taken.
  const students = useStudents(cls.id, true);
  const latest = useLatestAssessments(cls.id);
  const t = useT();
  const navigate = useNavigate();
  const space = useSpace();
  const [adding, setAdding] = useState(false);
  const all = students.data ?? [];
  const present = all.filter((s) => !s.archivedAt);
  const results = new Map((latest.data ?? []).map((a) => [a.studentId, a]));
  const heard = present.filter((s) => results.has(s.id)).length;
  const ready = students.data !== undefined && latest.data !== undefined;
  const title = t(`${cls.name} sinf`, `Class ${cls.name}`);

  const header = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex min-w-0 flex-wrap flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl min-w-0">
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-3 rounded-field text-left break-all">
                {title}
                <svg aria-hidden viewBox="0 0 12 8" className="h-2 w-3 shrink-0" fill="none">
                  <path d="M1 1.5 6 6.5 11 1.5" stroke="currentColor" strokeWidth="2" />
                </svg>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuRadioGroup
                  value={cls.id}
                  onValueChange={(id) =>
                    void navigate({ to: "/$space", params: { space }, search: { class: id } })
                  }
                >
                  {classes.map((c) => (
                    <DropdownMenuRadioItem key={c.id} value={c.id}>
                      {t(`${c.name} sinf`, `Class ${c.name}`)}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() =>
                    void navigate({ to: "/$space", params: { space }, search: { new: true } })
                  }
                >
                  {t("Yangi sinf", "New class")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </h1>
          {ready && (
            <p className="text-small text-ink-soft">
              {t(
                `${present.length} o‘quvchi, ${heard} tasi tinglangan`,
                `${present.length} pupils, ${heard} heard`,
              )}
            </p>
          )}
        </div>
        {ready && present.length > 0 && (
          <Button
            variant="secondary"
            className="max-sm:hidden border-rule shadow-[0_2px_0_#e6dede]"
            onClick={() => setAdding(true)}
          >
            <UserPlus aria-hidden />
            {t("O‘quvchi qo‘shish", "Add pupils")}
          </Button>
        )}
      </div>
    </>
  );

  return (
    <main>
      <div className="min-h-[calc(100dvh-4rem)] bg-cover px-3 py-5 sm:px-6 sm:py-7 lg:px-8">
        <div className="mx-auto flex w-full max-w-desk flex-col gap-4 sm:gap-6">
          {header}
          <QueryStates queries={[students, latest]}>
            {() =>
              present.length === 0 ? (
                <div data-page className={SHEET}>
                  <p className="mb-4 max-w-[62ch]">
                    {t(
                      "Sinfda hali o‘quvchi yo‘q. Ismlarni yozing yoki ro‘yxatni nusxalab qo‘ying.",
                      "The class has no pupils yet. Type the names or paste a list.",
                    )}
                  </p>
                  <AddPupils classId={cls.id} pupils={all} />
                </div>
              ) : (
                <Pupils
                  cls={cls}
                  pupils={present}
                  latest={latest.data ?? []}
                  focus={focus}
                  onAdd={() => setAdding(true)}
                />
              )
            }
          </QueryStates>
        </div>
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        {/* A stray tap beside the box must not drop a pasted list. */}
        <DialogContent aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t("O‘quvchi qo‘shish", "Add pupils")}</DialogTitle>
          </DialogHeader>
          <AddPupils classId={cls.id} pupils={all} onDone={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </main>
  );
}

const SHEET = "rounded-[22px] border border-[#ebe4dc] bg-paper p-3 sm:p-5 shadow-[0_4px_0_#f3ebdf]";
const VIEW_KEY = "savod:class-view";

/** Pages or the list, remembered on the device. */
function useView() {
  const [list, setList] = useState(false);
  useEffect(() => {
    try {
      setList(window.localStorage.getItem(VIEW_KEY) === "list");
    } catch {
      // Blocked storage: the pages.
    }
  }, []);
  const choose = (next: boolean) => {
    setList(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next ? "list" : "pages");
    } catch {
      // Not remembered.
    }
  };
  return [list, choose] as const;
}

function Pupils({
  cls,
  pupils,
  latest,
  focus,
  onAdd,
}: {
  cls: Class;
  pupils: Student[];
  latest: Assessment[];
  focus?: Focus;
  onAdd: () => void;
}) {
  const t = useT();
  const { lang } = useLang();
  const space = useSpace();
  const navigate = useNavigate();
  const { away, markAway, bringBack } = useAway(space, cls.id);
  const rows = registerRows(pupils, latest);
  const dayOne = rows.every((r) => !r.result);
  const now = new Date();
  const entries = upNext(pupils, latest, now, away);
  const awayCount = pupils.filter((p) => away.has(p.id)).length;
  // With nobody left today: the next due day, or tomorrow when somebody is only away.
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const due = nextTurn(pupils, latest);
  const nextDate = awayCount > 0 || (due && due < tomorrow) ? tomorrow : due;

  const active = dayOne ? undefined : focus;
  const shown = active ? rows.filter((r) => r.result?.score.focus === active) : rows;
  const count = (f: Focus) => rows.filter((r) => r.result?.score.focus === f).length;
  const filters = [
    { value: undefined, label: t("Hammasi", "All"), count: rows.length },
    ...FOCUSES.map((f) => ({ value: f, label: focusName(f, lang), count: count(f) })),
  ];
  const choose = (value: Focus | undefined) =>
    void navigate({
      to: "/$space",
      params: { space },
      search: { class: cls.id, focus: value },
      replace: true,
      resetScroll: false,
    });
  const activity = active && activities.find((a) => a.focus === active);
  const missed = shown.flatMap(({ result }) =>
    result ? practiceWords(result.assessment.passage, result.score.missed) : [],
  );

  const [list, setList] = useView();
  const [chosen, setChosen] = useState<string | null>(null);
  const words = classWords(pupils, latest);
  const word = list ? undefined : words.find((w) => w.key === chosen);
  // Every page a word lights up should be in sight: if one is not, the wall moves to the top.
  useEffect(() => {
    if (!chosen) return;
    const lit = [...document.querySelectorAll("[data-lit]")];
    const floor =
      window.innerHeight -
      (document.querySelector("[data-class-words]")?.getBoundingClientRect().height ?? 0);
    const seen = (el: Element) => {
      const box = el.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= floor;
    };
    if (lit.every(seen)) return;
    lit[0]?.closest("ol")?.scrollIntoView({ block: "start" });
    if (!lit.some(seen)) lit[0]?.scrollIntoView({ block: "nearest" });
  }, [chosen]);

  const hasErrors = rows.some((r) =>
    r.result?.assessment.marks.some((m) => m.kind !== "self-corrected"),
  );
  const hasWaits = rows.some((r) => r.result?.assessment.speech?.pauses.length);

  return (
    <>
      <UpNext
        entries={entries}
        dayOne={dayOne && entries.length > 0}
        awayCount={awayCount}
        dueAway={dueAreAway(pupils, latest, now, away)}
        nextDate={nextDate}
        onAway={markAway}
        onBringBack={bringBack}
      />
      <div data-page className={SHEET}>
        <DraftNotice pupils={pupils} />
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-rule pb-3">
          {dayOne ? (
            <p className="text-small text-ink-soft">
              {t(
                "Har bir o‘quvchining sahifasi birinchi tinglashdan keyin to‘ladi.",
                "Each pupil’s page fills in after their first reading.",
              )}
            </p>
          ) : (
            <>
              <label className="block min-w-0 flex-1 md:hidden">
                <span className="sr-only">{t("Ro‘yxatni saralash", "Filter the list")}</span>
                <select
                  value={active ?? ""}
                  onChange={(e) => choose((e.target.value || undefined) as Focus | undefined)}
                  className="min-h-11 w-full rounded-field border border-control bg-paper px-2 text-small"
                >
                  {filters.map((f) => (
                    <option key={f.label} value={f.value ?? ""}>
                      {f.label} ({f.count})
                    </option>
                  ))}
                </select>
              </label>
              <div
                role="group"
                aria-label={t("Ro‘yxatni saralash", "Filter the list")}
                className="hidden flex-wrap gap-1 md:flex"
              >
                {filters.map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    aria-pressed={f.value === active}
                    onClick={() => choose(f.value)}
                    className="min-h-11 cursor-pointer rounded-action px-2 text-small text-ink-soft hover:bg-leaf aria-pressed:bg-leaf aria-pressed:text-[#5232b5]"
                  >
                    {f.label} <span className="ml-1 font-semibold tabular-nums">{f.count}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <div
            role="group"
            aria-label={t("Ko‘rinish", "View")}
            className="ml-auto flex shrink-0 rounded-action bg-[#f4f3f8] p-1"
          >
            {[
              { value: false, label: t("Daftarlar", "Pages") },
              { value: true, label: t("Ro‘yxat", "List") },
            ].map((v) => (
              <button
                key={v.label}
                type="button"
                aria-pressed={v.value === list}
                onClick={() => setList(v.value)}
                className="inline-flex items-center gap-2 min-h-10 cursor-pointer rounded-field px-2 text-small sm:px-3 aria-pressed:bg-paper aria-pressed:shadow-sm aria-pressed:text-[#5333ba]"
              >
                {v.value ? <List size={16} aria-hidden /> : <LayoutGrid size={16} aria-hidden />}{" "}
                {v.label}
              </button>
            ))}
          </div>
        </div>
        {activity && shown.length > 0 && (
          <GroupActivity
            key={activity.id}
            activity={activity}
            missed={missed.slice(0, 12)}
            group={`${t(`${cls.name} sinf`, `Class ${cls.name}`)}, ${focusName(active, lang)}`}
          />
        )}
        {shown.length === 0 && (
          <p className="mb-3">
            {t("Bu guruhda hozircha hech kim yo‘q.", "Nobody is in this group yet.")}
          </p>
        )}
        {list ? (
          shown.length > 0 && <Register rows={shown} dayOne={dayOne} />
        ) : (
          <PageWall rows={rows} focus={active} word={word} />
        )}
        <Button variant="secondary" className="mt-4 w-full sm:hidden" onClick={onAdd}>
          {t("O‘quvchi qo‘shish", "Add pupils")}
        </Button>
        {!list && (hasErrors || hasWaits) && (
          <div className="my-4 flex flex-wrap items-center gap-x-5 gap-y-1 text-small text-ink-soft">
            {hasErrors && (
              <p className="flex items-center gap-2">
                <span aria-hidden className="h-1.5 w-5 rounded-[1px] bg-pen" />
                {t("Boshqacha o‘qidi yoki tashlab ketdi", "Read differently or skipped")}
              </p>
            )}
            {hasWaits && (
              <p className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="h-3 w-5 rounded-[2px] border-b border-marker-ink bg-marker"
                />
                {t("Kutib qoldi", "Waited")}
              </p>
            )}
            {hasWaits && space === "demo" && <p>{t(...SAMPLE_RHYTHM_LABEL)}</p>}
          </div>
        )}
        {!list && words.length > 0 && (
          <ClassWords words={words} chosen={word} onChoose={setChosen} />
        )}
      </div>
    </>
  );
}
