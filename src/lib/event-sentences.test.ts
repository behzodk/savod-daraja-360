import { describe, expect, it } from "vitest";

import { sentenceOf } from "@/components/passage/letters";
import { builtinPassages } from "./content";
import { EVENT_SENTENCES, eventSentences } from "./event-sentences";
import { tokenize } from "./score";
import { TEST_PASSAGE } from "./test-reading";

const texts = [...builtinPassages, TEST_PASSAGE];

describe("event sentences", () => {
  it("covers the twelve built-in texts and the test text", () => {
    expect(Object.keys(EVENT_SENTENCES).sort()).toEqual(texts.map((p) => p.id).sort());
  });

  it.each(texts)("$id: every event has sentences, and every index exists", (passage) => {
    const count = sentenceOf(tokenize(passage.body)).at(-1)! + 1;
    const map = EVENT_SENTENCES[passage.id];
    expect(map).toHaveLength(passage.events.length);
    for (const sentences of map) {
      expect(sentences.length).toBeGreaterThan(0);
      for (const s of sentences) expect(s >= 0 && s < count).toBe(true);
    }
  });

  it("does not guess for a changed or unknown text", () => {
    const [first] = builtinPassages;
    expect(eventSentences(first)).toBe(EVENT_SENTENCES[first.id]);
    expect(eventSentences({ ...first, body: `${first.body} Yana.` })).toBeNull();
    expect(eventSentences({ ...first, id: "own" })).toBeNull();
  });
});
