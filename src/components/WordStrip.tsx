import { X } from "lucide-react";
import { useMemo } from "react";

import { findMark, removeMark, setSaid, skipSentence } from "./marks";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { tokenize } from "@/lib/score";
import { LIMITS, type Mark } from "@/lib/types";

/** The selected word in the check step. Its pens are the PenBar, not part of this strip. */
export function WordStrip({
  body,
  word,
  marks,
  onMarks,
  onClose,
}: {
  body: string;
  word: number;
  marks: Mark[];
  onMarks: (marks: Mark[]) => void;
  onClose: () => void;
}) {
  const t = useT();
  const tokens = useMemo(() => tokenize(body), [body]);
  const text = tokens[word]?.text;
  if (text === undefined) return null;
  const mark = findMark(marks, word);

  return (
    // Short, so the passage above the dock stays in view on a phone.
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <p lang="uz" className="min-w-0 flex-1 truncate font-reading text-lead">
          “{text}”
        </p>
        {mark && (
          <Button
            variant="secondary"
            className="text-small"
            onClick={() => onMarks(removeMark(marks, word))}
          >
            {t("Belgini olib tashlash", "Remove mark")}
          </Button>
        )}
        <Button variant="text" size="icon" aria-label={t("Yopish", "Close")} onClick={onClose}>
          <X aria-hidden />
        </Button>
      </div>

      {mark?.kind !== "skipped" && mark && (
        <Field label={t("Bola nima dedi?", "What did the child say?")}>
          <Input
            id="word-said"
            placeholder={t("Yozmasangiz ham bo‘ladi", "Optional")}
            lang="uz"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={LIMITS.said}
            value={mark.said ?? ""}
            onChange={(e) => onMarks(setSaid(marks, word, e.target.value))}
            onFocus={(e) => {
              // The phone keyboard covers the lower half of the screen.
              if (window.matchMedia("(max-width: 639px)").matches) {
                e.target.scrollIntoView({ block: "center" });
              }
            }}
          />
        </Field>
      )}
      <Button
        variant="text"
        className="self-start"
        onClick={() => onMarks(skipSentence(tokens, marks, word))}
      >
        {t("Gap oxirigacha tashlab ketdi", "Skipped to the end of the sentence")}
      </Button>
    </div>
  );
}
