import { BookOpenText, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useSpace } from "@/lib/space";
import type { SessionStep } from "@/lib/types";

const STEPS: SessionStep[] = ["text", "read", "quiz", "check"];

/** Who, which of the four steps, and the way out. */
export function StepLine({
  name,
  step,
  onLeave,
}: {
  name: string;
  step: SessionStep;
  onLeave: () => void;
}) {
  const t = useT();
  const space = useSpace();
  const names: Record<SessionStep, string> = {
    text: t("Matn", "Text"),
    read: t("O‘qish", "Reading"),
    quiz: t("Savollar", "Quiz"),
    check: t("Natija", "Result"),
    understand: t("Natija", "Result"),
  };
  return (
    <header className="sticky top-0 z-20 flex min-h-14 items-center gap-3 border-b bg-paper px-4 sm:px-6">
      <BookOpenText aria-hidden className="size-10 rounded-action bg-[#6142ca] p-2 text-paper" />
      <p className="min-w-0 flex-1">
        <span className="block truncate font-[560]">{name}</span>
        <span className="block text-small text-ink-soft">
          {STEPS.indexOf(step === "understand" ? "check" : step) + 1} / {STEPS.length} {names[step]}
          {space === "demo" && t(", namuna", ", sample")}
        </span>
      </p>
      <ol className="hidden gap-4 md:flex mr-4">
        {STEPS.map((item, i) => (
          <li
            key={item}
            aria-current={item === (step === "understand" ? "check" : step) ? "step" : undefined}
            className="flex items-center gap-2 text-small text-ink-soft aria-[current=step]:font-bold aria-[current=step]:text-[#5433bc] group"
          >
            <span className="grid size-7 place-items-center rounded-full bg-leaf group-aria-[current=step]:bg-[#6142ca] group-aria-[current=step]:text-paper">
              {i + 1}
            </span>
            {names[item]}
          </li>
        ))}
      </ol>
      <Button variant="secondary" onClick={onLeave}>
        <X aria-hidden />
        {t("Chiqish", "Leave")}
      </Button>
    </header>
  );
}
