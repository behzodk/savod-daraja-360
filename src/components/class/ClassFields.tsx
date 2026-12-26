import { useId } from "react";

import type { ClassError, ClassValues } from "./class-values";
import { STARTING_TARGET } from "./class-values";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useT } from "@/lib/i18n";
import { LIMITS, type Grade } from "@/lib/types";

const GRADES: Grade[] = [1, 2, 3, 4];

/** Grade as four 44px choices, used by the class forms and the text form. */
export function GradeField({
  value,
  onChange,
  label,
  error,
}: {
  value: Grade | null;
  onChange: (grade: Grade) => void;
  label: string;
  error?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <p id={id} className="font-[560]">
        {label}
      </p>
      <RadioGroup
        aria-labelledby={id}
        aria-describedby={error ? `${id}-error` : undefined}
        value={value ? String(value) : ""}
        onValueChange={(next) => onChange(Number(next) as Grade)}
        className="flex flex-wrap gap-x-4"
      >
        {GRADES.map((grade) => (
          <label key={grade} className="flex min-h-11 min-w-11 cursor-pointer items-center gap-2">
            <RadioGroupItem value={String(grade)} />
            {grade}
          </label>
        ))}
      </RadioGroup>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-small text-pen">
          {error}
        </p>
      )}
    </div>
  );
}

/** Name, grade and target. The target follows the grade until the teacher types one. */
export function ClassFields({
  value,
  onChange,
  errors,
  prefill,
}: {
  value: ClassValues;
  onChange: (value: ClassValues) => void;
  errors: ClassError[];
  /** New classes only: a saved target is never replaced. */
  prefill?: boolean;
}) {
  const t = useT();
  const untouched =
    !value.target ||
    (value.grade !== null && value.target === String(STARTING_TARGET[value.grade]));
  return (
    <>
      <Field
        label={t("Sinf nomi", "Class name")}
        hint={t("Masalan, 2-B", "For example, 2-B")}
        error={errors.includes("name") && t("Sinf nomini yozing.", "Enter a class name.")}
      >
        <Input
          value={value.name}
          maxLength={LIMITS.className}
          autoComplete="off"
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </Field>
      <GradeField
        label={t("Nechanchi sinf?", "Which grade?")}
        value={value.grade}
        error={errors.includes("grade") ? t("Sinfni tanlang.", "Choose a grade.") : undefined}
        onChange={(grade) =>
          onChange({
            ...value,
            grade,
            target: prefill && untouched ? String(STARTING_TARGET[grade]) : value.target,
          })
        }
      />
      <Field
        label={t(
          "Maqsad: bir daqiqada to‘g‘ri o‘qilgan so‘zlar",
          "Target: correct words in a minute",
        )}
        hint={t(
          "Bu davlat me’yori emas, boshlash uchun taxminiy son. Sinfingizga qarab o‘zgartiring. Bo‘sh qoldirsangiz, ravonlik baholanmaydi.",
          "This is not an official norm, only a number to start with. Change it to suit your class. If you leave it empty, smoothness is not judged.",
        )}
        error={
          errors.includes("target") &&
          t(
            "Maqsad 1 dan 250 gacha butun son bo‘lsin.",
            "The target must be a whole number from 1 to 250.",
          )
        }
      >
        <Input
          value={value.target}
          inputMode="numeric"
          maxLength={3}
          className="max-w-32"
          onChange={(e) => onChange({ ...value, target: e.target.value })}
        />
      </Field>
    </>
  );
}
