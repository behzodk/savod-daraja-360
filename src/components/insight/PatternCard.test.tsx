import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { lostMiddle } from "./insights";
import { PatternCard } from "./PatternCard";
import { LangProvider } from "@/lib/i18n";

describe("a lost middle on the card", () => {
  it.each([
    ["ketayotganda", "ketganda", "ket", "ayot", "ganda"],
    ["sumkasini", "sumkani", "sumka", "si", "ni"],
    ["qoldirganini", "qolganini", "qol", "dir", "ganini"],
  ])("strikes only what %s lost", (word, said, start, lost, end) => {
    expect(lostMiddle(word, said)).toEqual({ start, lost, end });
    const examples = [{ word: 0, text: word, said }];
    const card = renderToStaticMarkup(
      <LangProvider lang="en">
        <PatternCard pattern={{ kind: "middle-dropped", misreads: 2, examples }} />
      </LangProvider>,
    );
    expect(card).toMatch(new RegExp(`${start}<span[^>]*line-through[^>]*>${lost}</span>${end}`));
  });
});
