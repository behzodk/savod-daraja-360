import type { PassageWord, PauseEvent, WordStatus } from "@/lib/savod/types";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Marks follow the way a teacher annotates a running record, so correct words stay unmarked.
const statusClass: Record<WordStatus, string> = {
  unread: "",
  current: "",
  correct: "",
  omitted: "text-help line-through decoration-2",
  substituted: "text-help underline decoration-wavy decoration-1 underline-offset-[0.3em]",
  hesitation: "marker",
  repeated: "underline decoration-dotted decoration-2 underline-offset-[0.3em]",
};

const statusLabel: Record<WordStatus, string> = {
  unread: "Tekshirilmagan",
  current: "Tekshirilmagan",
  correct: "To‘g‘ri",
  omitted: "Tashlab ketilgan",
  substituted: "Almashtirilgan",
  hesitation: "Ikkilanish",
  repeated: "Takrorlangan",
};

interface Props {
  words: PassageWord[];
  pauses?: PauseEvent[];
  showWords?: boolean;
  onMarkCorrect?: (word: PassageWord) => void;
}

export function ReadingPassage({ words, pauses = [], showWords = true, onMarkCorrect }: Props) {
  return (
    <p className="reading-text max-w-[62ch]">
      {words.map((w) => {
        const pause = pauses.find((p) => p.beforeWordIndex === w.index);
        const marked = showWords && statusClass[w.status] !== "";
        return (
          <span key={w.id}>
            {pause && (
              <span className="mr-2.5 ml-1 inline-block rounded border border-input bg-card px-1.5 align-middle font-sans text-sm leading-6 font-medium whitespace-nowrap">
                <span className="sr-only">Pauza </span>
                {pause.durationSec.toFixed(1).replace(".", ",")} s
              </span>
            )}
            {!marked ? (
              w.text
            ) : onMarkCorrect ? (
              <WordDetails word={w} onMarkCorrect={onMarkCorrect} />
            ) : (
              <Word word={w} />
            )}{" "}
          </span>
        );
      })}
    </p>
  );
}

function Word({ word }: { word: PassageWord }) {
  const text = <span className={statusClass[word.status]}>{word.text}</span>;
  if (word.status !== "substituted" || !word.detectedText || word.detectedText === "—") return text;
  return (
    <ruby>
      {text}
      <rt className="font-sans text-sm font-medium text-help">{word.detectedText}</rt>
    </ruby>
  );
}

function WordDetails({
  word,
  onMarkCorrect,
}: {
  word: PassageWord;
  onMarkCorrect: (word: PassageWord) => void;
}) {
  return (
    <Popover>
      <PopoverTrigger
        className="cursor-pointer rounded hover:bg-muted"
        aria-label={`${word.text}: ${statusLabel[word.status]}`}
      >
        <Word word={word} />
      </PopoverTrigger>
      <PopoverContent>
        <div className="font-reading text-xl">{word.text}</div>
        <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 text-sm">
          <dt className="text-muted-foreground">Holat</dt>
          <dd className="text-right font-medium">{statusLabel[word.status]}</dd>
          {word.detectedText && word.detectedText !== "—" && (
            <>
              <dt className="text-muted-foreground">Eshitilgan so‘z</dt>
              <dd className="text-right font-medium">{word.detectedText}</dd>
            </>
          )}
          {word.startTime !== undefined && (
            <>
              <dt className="text-muted-foreground">Vaqt</dt>
              <dd className="text-right tabular-nums">{word.startTime.toFixed(1)} s</dd>
            </>
          )}
          {word.confidence !== undefined && (
            <>
              <dt className="text-muted-foreground">Ishonchlilik</dt>
              <dd className="text-right tabular-nums">{Math.round(word.confidence * 100)}%</dd>
            </>
          )}
        </dl>
        <Button variant="outline" className="mt-4 w-full" onClick={() => onMarkCorrect(word)}>
          To‘g‘ri deb belgilash
        </Button>
      </PopoverContent>
    </Popover>
  );
}

export function ReadingLegend({ pauses = false }: { pauses?: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
      {(["omitted", "substituted", "hesitation"] as const).map((s) => (
        <li key={s}>
          <span className={cn("mr-2 font-reading text-foreground", statusClass[s])}>so‘z</span>
          {statusLabel[s]}
        </li>
      ))}
      {pauses && (
        <li>
          <span className="mr-2 rounded border border-input px-1.5 font-medium text-foreground">
            1,4 s
          </span>
          So‘zdan oldingi pauza
        </li>
      )}
    </ul>
  );
}
