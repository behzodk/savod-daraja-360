import { parseNames } from "./names";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { useT } from "@/lib/i18n";
import { LIMITS } from "@/lib/types";

/** The pasted register, counted as it is typed. */
export function NamesField({
  value,
  onChange,
  existing = [],
}: {
  value: string;
  onChange: (value: string) => void;
  existing?: string[];
}) {
  const t = useT();
  const { names, duplicates, tooLong } = parseNames(value, existing);
  return (
    <div className="flex flex-col gap-1">
      <Field
        label={t("O‘quvchilar", "Pupils")}
        hint={t(
          "Jurnaldagi tartibda, har qatorga bitta ism. Ro‘yxatni nusxalab qo‘ysangiz ham bo‘ladi.",
          "In register order, one name per line. You can paste a list.",
        )}
        error={
          tooLong.length > 0 &&
          t(
            `Ism ${LIMITS.personName} belgidan oshmasin: ${tooLong[0].slice(0, 30)}…`,
            `A name can have at most ${LIMITS.personName} characters: ${tooLong[0].slice(0, 30)}…`,
          )
        }
      >
        <Textarea
          rows={8}
          value={value}
          autoCapitalize="words"
          spellCheck={false}
          onChange={(e) => onChange(e.target.value)}
        />
      </Field>
      <div aria-live="polite" className="text-small">
        <p>{t(`${names.length} ta ism`, `${names.length} names`)}</p>
        {duplicates.map((name) => (
          <p key={name}>
            {t(
              `${name} ikki marta yozilgan. Farqlash uchun familiyasining bosh harfini qo‘shing.`,
              `${name} appears twice. Add a surname initial to tell them apart.`,
            )}
          </p>
        ))}
      </div>
    </div>
  );
}
