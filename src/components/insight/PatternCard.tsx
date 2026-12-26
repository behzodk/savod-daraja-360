/** Words lined up where they part from what was said, so the habit is seen before it is read. */
import { lostMiddle, type Pattern } from "./insights";
import { splitSaid } from "@/components/passage/letters";
import { useT } from "@/lib/i18n";

export function PatternCard({ pattern }: { pattern: Pattern }) {
  const t = useT();
  return (
    <figure
      lang="uz"
      className="w-fit max-w-full rounded-sheet border border-cover-deep bg-paper px-5 py-4 font-reading text-[1.25rem] leading-snug sm:text-[1.5rem]"
    >
      <ul className="flex flex-col gap-3">
        {pattern.examples.map(({ word, said, text }) => (
          <li key={word}>
            <span className="sr-only">
              {t(`“${text}” o‘rniga “${said}”`, `“${said}” instead of “${text}”`)}
            </span>
            {pattern.kind === "middle-dropped" ? (
              <Middle word={text} said={said} />
            ) : (
              <Parted word={text} said={said} />
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}

function Parted({ word, said }: { word: string; said: string }) {
  const split = splitSaid(word, said);
  return (
    // The shared start ends on one line down the card: every example parts at the same place.
    <span aria-hidden className="grid grid-cols-[minmax(6rem,auto)_minmax(5rem,auto)]">
      <span className="border-r-2 border-cover-deep pr-2 text-right">{split.shared}</span>
      <span className="pl-2 text-ink-soft">{split.expected || " "}</span>
      <span className="border-r-2 border-cover-deep pr-2 text-right">{split.shared}</span>
      <span className="pl-2 font-bold text-pen">{split.said || " "}</span>
    </span>
  );
}

function Middle({ word, said }: { word: string; said: string }) {
  const { start, lost, end } = lostMiddle(word, said);
  return (
    <span aria-hidden className="flex flex-col">
      <span>
        {start}
        <span className="text-ink-soft line-through decoration-pen decoration-2">{lost}</span>
        {end}
      </span>
      <span className="font-bold text-pen">{said}</span>
    </span>
  );
}
