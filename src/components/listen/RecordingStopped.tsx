import { Notice } from "@/components/Notice";
import { useT } from "@/lib/i18n";

/** The clock runs on after a recording has ended, so the screen has to say that it has. */
export function RecordingStopped({
  uzbek,
}: {
  /** On the child's page, which is Uzbek whatever the teacher reads. */
  uzbek?: boolean;
}) {
  const t = useT();
  const uz =
    "Ovoz yozuvi to‘xtadi, yozuvda o‘qishning hammasi bo‘lmasligi mumkin. Belgilar va vaqtga ta’sir qilmaydi.";
  return (
    <Notice>
      {uzbek
        ? uz
        : t(
            uz,
            "The recording stopped, so it may not hold the whole reading. Marks and time are not affected.",
          )}
    </Notice>
  );
}
