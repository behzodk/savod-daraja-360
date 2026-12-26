import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { useRef, useState } from "react";
import { z } from "zod";

import { PrintSheet } from "@/components/class/PrintSheet";
import { Failure, PAGE, QueryStates } from "@/components/class/States";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageThumb } from "@/components/passage/PageThumb";
import { ClassTrace } from "@/components/texts/ClassTrace";
import { TextForm } from "@/components/texts/TextForm";
import { emptyText, textValues, wordCount } from "@/components/texts/text-values";
import { Button } from "@/components/ui/button";
import { builtinPassages } from "@/lib/content";
import { useT } from "@/lib/i18n";
import { useClasses, useDeleteText, useTexts } from "@/lib/queries";
import { useSpace } from "@/lib/space";
import type { Observation, Passage, Text } from "@/lib/types";
import { cn } from "@/lib/utils";

const search = z.object({ text: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/$space/texts")({
  validateSearch: (value: Record<string, unknown>) => search.parse(value),
  component: TextsRoute,
});

const paragraphs = (body: string) => body.split("\n").filter((p) => p.trim());

/** A text nobody has read yet, as the miniature of its page. */
const unread = (passage: Passage): Observation => ({
  passage,
  seconds: 0,
  lastWord: wordCount(passage.body) - 1,
  marks: [],
  retell: null,
  answers: [],
  targetWcpm: null,
});

/** What the child holds: the title and the text, nothing else. */
function TextSheet({ text }: { text: Passage }) {
  return (
    <PrintSheet lang="uz">
      <div className="font-reading text-[20pt] leading-[1.8]">
        <h1 className="font-bold">{text.title}</h1>
        {paragraphs(text.body).map((p, i) => (
          <p key={i} className="mt-4">
            {p}
          </p>
        ))}
      </div>
    </PrintSheet>
  );
}

function TextsRoute() {
  const texts = useTexts();
  return (
    <main className={PAGE}>
      <QueryStates queries={[texts]}>{() => <Texts own={texts.data!} />}</QueryStates>
    </main>
  );
}

function Texts({ own }: { own: Passage[] }) {
  const t = useT();
  const space = useSpace();
  const navigate = useNavigate({ from: Route.fullPath });
  const { text: openId } = Route.useSearch();
  const [form, setForm] = useState<{ id: string; initial: ReturnType<typeof emptyText> } | null>(
    null,
  );
  const formDirty = useRef(false);
  const [printing, setPrinting] = useState<Passage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const remove = useDeleteText();

  const all: Text[] = [
    ...own.map((p): Text => ({ ...p, source: "own" })),
    ...builtinPassages.map((p): Text => ({ ...p, source: "builtin" })),
  ];
  const open = all.find((p) => p.id === openId);
  // On a wide screen the right side is never empty: the first text of the class's grade. A
  // phone shows the list until a text is chosen.
  const grade = useClasses().data?.[0]?.grade;
  const shown = open ?? all.find((p) => p.source === "builtin" && p.grade === grade);
  const added = {
    name: t("O‘zingiz qo‘shgan", "Added by you"),
    texts: all.filter((p) => p.source === "own"),
  };
  const builtin = [1, 2, 3, 4].map((grade) => ({
    name: t(`${grade}-sinf`, `Grade ${grade}`),
    texts: all.filter((p) => p.source === "builtin" && p.grade === grade),
  }));
  const groups = own.length ? [added, ...builtin] : [...builtin, added];
  const words = (p: Passage) => {
    const n = wordCount(p.body);
    return t(`${n} so‘z`, `${n} words`);
  };

  function print(text: Passage) {
    setPrinting(text);
    // After React has put the sheet on the page.
    requestAnimationFrame(() => requestAnimationFrame(() => window.print()));
  }

  const show = (id?: string) => void navigate({ search: { text: id } });
  const closeForm = () => {
    formDirty.current = false;
    setForm(null);
  };
  const start = (id: string, initial: ReturnType<typeof emptyText>) => {
    setForm({ id, initial });
    window.scrollTo(0, 0);
  };

  const printButton = (text: Passage, named: boolean) => (
    <Button
      variant={named ? "text" : "secondary"}
      className={named ? "min-w-11 shrink-0" : "shrink-0"}
      aria-label={named ? t(`Chop etish: ${text.title}`, `Print: ${text.title}`) : undefined}
      onClick={() => print(text)}
    >
      <Printer aria-hidden />
      {!named && t("Chop etish", "Print")}
    </Button>
  );

  const sheet = printing ?? shown;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="type-title">{t("Matnlar", "Texts")}</h1>
        {!form && (
          <Button onClick={() => start(crypto.randomUUID(), emptyText())}>
            {t("Matn qo‘shish", "Add a text")}
          </Button>
        )}
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
        {/* The shelf. On a phone the open text replaces it. */}
        <div className={cn("flex flex-col gap-8", (open || form) && "hidden lg:flex")}>
          {groups.map((group) => (
            <section key={group.name}>
              <h2 className="type-heading mb-2 border-b-[3px] border-cover-deep pb-1">
                {group.name}
              </h2>
              {group === added && !own.length ? (
                <p className="max-w-[62ch] text-small text-ink-soft">
                  {t(
                    "O‘zingiz yozgan yoki foydalanishga ruxsatingiz bor matnni qo‘shishingiz mumkin.",
                    "You can add a text you have written or are allowed to use.",
                  )}
                </p>
              ) : (
                <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5 lg:grid-cols-3">
                  {group.texts.map((text) => (
                    <li key={text.id} className="flex min-w-0 flex-col items-center">
                      <Link
                        to="/$space/texts"
                        params={{ space }}
                        search={{ text: text.id }}
                        // With typed work the form's guard asks first, and closes it on "Leave".
                        onClick={() => {
                          if (!formDirty.current) setForm(null);
                        }}
                        aria-current={text.id === openId ? "page" : undefined}
                        className={cn(
                          "group flex w-full flex-1 flex-col items-center gap-1 rounded-field p-1 text-center aria-[current=page]:bg-ink-wash",
                          !open && !form && text.id === shown?.id && "lg:bg-ink-wash",
                        )}
                      >
                        <span className="block w-full max-w-[5.5rem] transition-transform duration-[160ms] group-hover:-translate-y-0.5">
                          <PageThumb observation={unread(text)} />
                        </span>
                        <span lang="uz" className="font-reading leading-tight break-words">
                          {text.title}
                        </span>
                        <span className="text-small text-ink-soft">{words(text)}</span>
                      </Link>
                      {printButton(text, true)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div
          className={cn(
            "min-w-0",
            !open && !form && "hidden lg:block",
            // The desk: the open page lies on it and hangs over its lower edge.
            !form && shown && "mb-12 flex flex-col bg-cover px-2 pt-2 sm:px-6 sm:pt-6",
          )}
        >
          {form ? (
            <TextForm
              key={form.id}
              id={form.id}
              initial={form.initial}
              dirtyRef={formDirty}
              onCancel={closeForm}
              onSaved={(id) => {
                closeForm();
                setPrinting(null);
                // Saved: the guard, not yet re-rendered, must not ask.
                void navigate({ search: { text: id }, ignoreBlocker: true });
              }}
            />
          ) : shown ? (
            <article className="-mb-12 flex flex-col gap-4 rounded-sheet border border-cover-deep bg-paper p-4 sm:p-6">
              <Button
                variant="text"
                className="self-start lg:hidden"
                onClick={() => show(undefined)}
              >
                ‹ {t("Matnlar", "Texts")}
              </Button>
              <h2 lang="uz" className="type-heading break-words">
                {shown.title}
              </h2>
              <p className="text-small text-ink-soft">
                {t(`${shown.grade}-sinf`, `Grade ${shown.grade}`)}, {words(shown)}
              </p>
              <ClassTrace key={shown.id} text={shown} />
              {shown.events.length > 0 && (
                <section>
                  <h3 className="font-[560]">{t("Asosiy voqealar", "Key events")}</h3>
                  <ul lang="uz" className="mt-1 list-disc pl-5">
                    {shown.events.map((event, i) => (
                      <li key={i}>{event}</li>
                    ))}
                  </ul>
                </section>
              )}
              {shown.questions.length > 0 && (
                <section>
                  <h3 className="font-[560]">{t("Savollar", "Questions")}</h3>
                  <ol lang="uz" className="mt-1 list-decimal pl-5">
                    {shown.questions.map((q, i) => (
                      <li key={i} className="mb-2">
                        {q.ask}
                        {q.answer && <span className="block text-ink-soft">{q.answer}</span>}
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              <div className="flex flex-wrap gap-3">
                {printButton(shown, false)}
                {shown.source === "own" && (
                  <>
                    <Button variant="secondary" onClick={() => start(shown.id, textValues(shown))}>
                      {t("Tahrirlash", "Edit")}
                    </Button>
                    <Button variant="secondary" onClick={() => setDeleting(true)}>
                      {t("O‘chirish", "Delete")}
                    </Button>
                  </>
                )}
              </div>
            </article>
          ) : null}
        </div>
      </div>

      {sheet && <TextSheet text={sheet} />}

      <ConfirmDialog
        open={deleting && !!shown}
        onOpenChange={(next) => {
          setDeleting(next);
          if (!next) remove.reset();
        }}
        title={t(`“${shown?.title}” o‘chirilsinmi?`, `Delete “${shown?.title}”?`)}
        text={t(
          "Avvalgi natijalarda bu matn saqlanib qoladi.",
          "Earlier results keep their copy of this text.",
        )}
        verb={t("O‘chirish", "Delete")}
        busy={remove.isPending}
        busyVerb={t("O‘chirilmoqda…", "Deleting…")}
        error={
          remove.error ? (
            <Failure
              error={remove.error}
              message={t("O‘chirilmadi. Qayta urinib ko‘ring.", "Not deleted. Try again.")}
            />
          ) : null
        }
        onConfirm={() =>
          shown &&
          remove.mutate(shown.id, {
            onSuccess: () => {
              setDeleting(false);
              setPrinting(null);
              show(undefined);
            },
          })
        }
      />
    </>
  );
}
