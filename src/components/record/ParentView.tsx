import * as Dialog from "@radix-ui/react-dialog";
import { Printer } from "lucide-react";

import { parentStory } from "@/components/record/parent";
import { ParentSheet } from "@/components/record/ParentSheet";
import { ReadingSheet } from "@/components/passage/ReadingSheet";
import { Button } from "@/components/ui/button";
import { SAMPLE_RHYTHM_LABEL } from "@/lib/demo-data";
import { formatDate } from "@/lib/format";
import { LangProvider } from "@/lib/i18n";
import type { Assessment } from "@/lib/types";
import { tashkentDay } from "@/lib/up-next";

const heading = (name: string, assessment: Assessment) =>
  // "Today" only when it was today.
  tashkentDay(new Date(assessment.assessedAt)) === tashkentDay(new Date())
    ? `${name} bugun shunday o‘qidi`
    : `${name} ${formatDate(assessment.assessedAt, "uz")}da shunday o‘qidi`;

/** The page the teacher turns round at the school door: full screen, one button to leave. */
export function ParentView({
  name,
  teacher,
  assessment,
  sample,
  onClose,
}: {
  name: string;
  teacher: string;
  assessment: Assessment;
  /** The sample class: say where the rhythm comes from. */
  sample: boolean;
  onClose: () => void;
}) {
  const story = parentStory(name, assessment);
  const title = heading(name, assessment);
  return (
    // Uzbek whatever the teacher reads in, down to what a screen reader hears.
    <LangProvider lang="uz">
      <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
        <Dialog.Portal>
          <Dialog.Content
            lang="uz"
            aria-describedby={undefined}
            // The heading, not the button that closes the page, is read first.
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              (e.currentTarget as HTMLElement).focus();
            }}
            className="fixed inset-0 z-50 overflow-y-auto bg-paper text-ink outline-none print:hidden"
          >
            <div className="bg-cover pt-4 pb-14">
              <div className="mx-auto flex max-w-sheet flex-wrap-reverse items-start justify-between gap-3 px-4 sm:px-6">
                <Dialog.Title className="min-w-0 type-title text-balance">{title}</Dialog.Title>
                <Dialog.Close asChild>
                  <Button variant="secondary" className="ml-auto">
                    Yopish
                  </Button>
                </Dialog.Close>
              </div>
            </div>
            <div className="mx-auto -mt-12 flex max-w-sheet flex-col gap-6 px-3 pb-10 sm:px-6">
              <div>
                <ReadingSheet observation={assessment} plain />
                {story.key && (
                  <p className="mt-2 px-1 text-small text-ink-soft">
                    {story.key}
                    {sample && ` ${SAMPLE_RHYTHM_LABEL[0]}`}
                  </p>
                )}
              </div>
              {story.facts.length > 0 && (
                <ul className="flex flex-col gap-2 px-1 type-insight">
                  {story.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              )}
              <section
                aria-labelledby="tonight"
                className="rounded-field border-l-4 border-cover-deep bg-leaf p-4 sm:p-6"
              >
                <h2 id="tonight" className="type-heading">
                  Bugun kechqurun
                </h2>
                <p className="mt-2 text-lead">{story.task}</p>
                {story.words.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 font-reading text-reading">
                    {story.words.map((word) => (
                      <li key={word}>{word}</li>
                    ))}
                  </ul>
                )}
              </section>
              <Button variant="secondary" className="self-start" onClick={() => window.print()}>
                <Printer aria-hidden />
                Chop etish
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <ParentSheet name={name} teacher={teacher} assessment={assessment} />
    </LangProvider>
  );
}
