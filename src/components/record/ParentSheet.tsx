import { PrintSheet } from "@/components/class/PrintSheet";
import { ReadingSheet } from "@/components/passage/ReadingSheet";
import { parentStory } from "@/components/record/parent";
import { formatDate } from "@/lib/format";
import { LangProvider } from "@/lib/i18n";
import type { Assessment } from "@/lib/types";

/** The parent view on paper: the page as it was read, the facts and one thing to do. */
export function ParentSheet({
  name,
  teacher,
  assessment,
}: {
  name: string;
  teacher: string;
  assessment: Assessment;
}) {
  const story = parentStory(name, assessment);
  return (
    <PrintSheet lang="uz">
      <LangProvider lang="uz">
        <h1 className="type-title">
          {name}ning o‘qishi, {formatDate(assessment.assessedAt, "uz", { year: true })}
        </h1>
        <p className="mt-3 mb-4">
          Assalomu alaykum! {name} “{assessment.passage.title}” matnini o‘qidi.
        </p>
        <ReadingSheet observation={assessment} plain />
        {story.key && <p className="mt-2 text-small">{story.key}</p>}
        {story.facts.map((fact) => (
          <p key={fact} className="mt-2 type-heading">
            {fact}
          </p>
        ))}
        <h2 className="mt-5 type-heading">Bugun kechqurun</h2>
        <p className="mt-1">{story.task}</p>
        {story.words.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-8 gap-y-2 font-reading text-[18pt]">
            {story.words.map((word) => (
              <li key={word}>{word}</li>
            ))}
          </ul>
        )}
        {teacher && <p className="mt-8">O‘qituvchi: {teacher}</p>}
      </LangProvider>
    </PrintSheet>
  );
}
