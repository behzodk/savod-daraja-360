import { useState, type FormEvent, type RefObject } from "react";

import { checkText, isShort, wordCount, type TextErrors, type TextValues } from "./text-values";
import { GradeField } from "@/components/class/ClassFields";
import { SaveError } from "@/components/class/States";
import { LeaveGuard } from "@/components/LeaveGuard";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
import { useSaveText } from "@/lib/queries";
import { LIMITS, type Question } from "@/lib/types";

export function TextForm({
  id,
  initial,
  onSaved,
  onCancel,
  dirtyRef,
}: {
  id: string;
  initial: TextValues;
  onSaved: (id: string) => void;
  onCancel: () => void;
  /** Kept current for the list beside the form. */
  dirtyRef: RefObject<boolean>;
}) {
  const t = useT();
  const save = useSaveText();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<TextErrors>({});
  // An error goes away once the teacher changes something; submitting checks again.
  const set = (next: Partial<TextValues>) => {
    setValues({ ...values, ...next });
    setErrors({});
  };
  const setQuestion = (index: number, next: Partial<Question>) =>
    set({ questions: values.questions.map((q, i) => (i === index ? { ...q, ...next } : q)) });
  const dirty = JSON.stringify(values) !== JSON.stringify(initial);
  dirtyRef.current = dirty;
  const tooLong = t("Juda uzun.", "Too long.");

  function submit(event: FormEvent) {
    event.preventDefault();
    const checked = checkText(values, id);
    setErrors(checked.errors ?? {});
    if (checked.text) save.mutate(checked.text, { onSuccess: () => onSaved(id) });
    else {
      const form = event.target as HTMLFormElement;
      requestAnimationFrame(() =>
        form
          .querySelector("[aria-invalid=true], [role=alert]")
          ?.scrollIntoView({ block: "center" }),
      );
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-sheet flex-col gap-4">
      <Field
        label={t("Sarlavha", "Title")}
        error={errors.title && t("Sarlavhani yozing.", "Enter a title.")}
      >
        <Input
          value={values.title}
          maxLength={LIMITS.title}
          onChange={(e) => set({ title: e.target.value })}
        />
      </Field>
      <GradeField
        label={t("Nechanchi sinf uchun?", "For which grade?")}
        value={values.grade}
        onChange={(grade) => set({ grade })}
        error={errors.grade && t("Sinfni tanlang.", "Choose a grade.")}
      />
      <Field
        label={t("Matn", "Text")}
        hint={
          isShort(values.body)
            ? t(
                `Matnda ${wordCount(values.body)} so‘z bor. Xulosa chiqarish uchun bu kam bo‘lishi mumkin.`,
                `The text has ${wordCount(values.body)} words. That may be too few to judge.`,
              )
            : undefined
        }
        error={
          errors.body === "missing"
            ? t("Matnni yozing.", "Enter the text.")
            : errors.body && tooLong
        }
      >
        <Textarea
          rows={10}
          lang="uz"
          value={values.body}
          maxLength={LIMITS.body}
          onChange={(e) => set({ body: e.target.value })}
          className="font-reading"
        />
      </Field>
      <Field
        label={t("Asosiy voqealar", "Key events")}
        hint={t(
          "Har qatorga bittadan. Bola hikoya qilganda shularni belgilaysiz.",
          "One per line. You tick these as the child retells.",
        )}
        error={
          errors.events === "many"
            ? t(`Ko‘pi bilan ${LIMITS.events} ta voqea.`, `At most ${LIMITS.events} events.`)
            : errors.events &&
              t(
                `Har qator ${LIMITS.line} belgidan oshmasin.`,
                `Each line can have at most ${LIMITS.line} characters.`,
              )
        }
      >
        <Textarea
          rows={5}
          value={values.events}
          onChange={(e) => set({ events: e.target.value })}
        />
      </Field>

      {values.questions.map((question, i) => {
        const bad = errors.question?.index === i ? errors.question.why : undefined;
        return (
          <fieldset key={i} className="flex flex-col gap-2 border-t border-rule pt-3">
            <legend className="sr-only">{t(`${i + 1}-savol`, `Question ${i + 1}`)}</legend>
            <Field
              label={t("Savol", "Question")}
              error={
                bad === "missing" ? t("Savolni yozing.", "Enter the question.") : bad && tooLong
              }
            >
              <Input
                value={question.ask}
                maxLength={LIMITS.line}
                onChange={(e) => setQuestion(i, { ask: e.target.value })}
              />
            </Field>
            <Field label={t("Kutilgan javob", "Expected answer")}>
              <Input
                value={question.answer}
                maxLength={LIMITS.line}
                onChange={(e) => setQuestion(i, { answer: e.target.value })}
              />
            </Field>
            <Button
              type="button"
              variant="text"
              className="self-start"
              onClick={() => set({ questions: values.questions.filter((_, j) => j !== i) })}
            >
              {t("Savolni olib tashlash", "Remove question")}
            </Button>
          </fieldset>
        );
      })}
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        disabled={values.questions.length >= LIMITS.questions}
        onClick={() =>
          set({ questions: [...values.questions, { ask: "", answer: "", kind: "literal" }] })
        }
      >
        {t("Savol qo‘shish", "Add a question")}
      </Button>

      <LeaveGuard dirty={dirty} onLeave={onCancel} />
      <SaveError error={save.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" busy={save.isPending} busyLabel={t("Saqlanmoqda…", "Saving…")}>
          {t("Saqlash", "Save")}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {t("Bekor qilish", "Cancel")}
        </Button>
      </div>
    </form>
  );
}
