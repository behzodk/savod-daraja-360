import { describe, expect, it } from "vitest";

import { builtinPassages } from "./content";
import { practiceWords } from "./practice";
import { tokenize } from "./score";

const NAMES =
  /^(Lola|Nodir|Zilola|Akmal|Madina|Temur|Salima|Karim|Dilshod|Jamshid|Nargiza|Sevara|Zuhra|Farrux)/;

const missed = (body: string) =>
  tokenize(body).map((t, word) => ({ word, text: t.text, kind: "skipped" as const }));

describe("practice words", () => {
  it("keeps the capital of names, and only of names, in every built-in text", () => {
    for (const passage of builtinPassages) {
      for (const word of practiceWords(passage, missed(passage.body))) {
        const capital = word !== word.toLowerCase();
        expect([passage.title, word, capital]).toEqual([passage.title, word, NAMES.test(word)]);
      }
    }
  });

  it("writes a sentence's first word small", () => {
    const passage = builtinPassages.find((p) => p.body.includes("Uchinchi"))!;
    expect(practiceWords(passage, missed(passage.body))).toContain("uchinchi");
  });
});
