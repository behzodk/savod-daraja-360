import { describe, expect, it } from "vitest";

import { align } from "./align";
import { tokenize } from "./score";

const tokens = tokenize("Lolaning mushugi bor. U oppoq. Bugun mushuk yo‘q.");
const all = ["lolaning", "mushugi", "bor", "u", "oppoq", "bugun", "mushuk", "yo'q"];

const proposeMarks = (...args: Parameters<typeof align>) => {
  const { marks, lastWord } = align(...args);
  return { marks, lastWord };
};

describe("align", () => {
  it("finds nothing in a faithful reading, whatever the case or apostrophe", () => {
    expect(proposeMarks(tokens, all)).toEqual({ marks: [], lastWord: 7 });
  });

  it("marks a skipped and a misread word", () => {
    const heard = ["Lolaning", "mushuk", "bor.", "oppoq", "bugun", "mushuk", "yoʻq"];
    expect(proposeMarks(tokens, heard).marks).toEqual([
      { word: 1, kind: "misread", said: "mushuk" },
      { word: 3, kind: "skipped" },
    ]);
  });

  it("ignores repeated and extra words", () => {
    const heard = ["lolaning", "lolaning", "mushugi", "eee", "bor", ...all.slice(3)];
    expect(proposeMarks(tokens, heard).marks).toEqual([]);
  });

  it("leaves the words after an early stop unread, not skipped", () => {
    expect(proposeMarks(tokens, all.slice(0, 4))).toEqual({ marks: [], lastWord: 3 });
  });

  it("proposes nothing for unrelated speech", () => {
    const heard = ["bir", "ikki", "uch", "to‘rt", "besh", "u"];
    expect(proposeMarks(tokens, heard)).toEqual({ marks: [], lastWord: null });
    expect(proposeMarks(tokens, [])).toEqual({ marks: [], lastWord: null });
  });

  it("keeps a heard word within the stored limit", () => {
    const heard = ["lolaning", "a".repeat(90), ...all.slice(2)];
    expect(proposeMarks(tokens, heard).marks[0].said).toHaveLength(60);
  });
});

describe("align, where the recording is hard to compare", () => {
  const read = (body: string, heard: string) => proposeMarks(tokenize(body), heard.split(" "));

  it("proposes the last two words when they are misread", () => {
    const heard = [...all.slice(0, 6), "mushik", "yoq"];
    expect(proposeMarks(tokens, heard)).toEqual({
      marks: [
        { word: 6, kind: "misread", said: "mushik" },
        { word: 7, kind: "misread", said: "yoq" },
      ],
      lastWord: 7,
    });
  });

  it("does not claim to have reached an end it could not match", () => {
    const heard = [...all.slice(0, 6), "daraxt", "olma"];
    expect(proposeMarks(tokens, heard)).toEqual({ marks: [], lastWord: 5 });
  });

  it("takes talk or a repeated word after an early stop for neither", () => {
    expect(read("Ali uyga keldi va non yedi.", "ali uyga keldi bo‘ldi")).toEqual({
      marks: [],
      lastWord: 2,
    });
    expect(proposeMarks(tokens, [...all.slice(0, 7), "mushuk"])).toEqual({
      marks: [],
      lastWord: 6,
    });
  });

  it("ignores repetitions and marks omissions", () => {
    const heard = "lolaning mushugi mushugi bor u u bugun mushuk yo‘q yo‘q".split(" ");
    expect(proposeMarks(tokens, heard).marks).toEqual([{ word: 4, kind: "skipped" }]);
  });

  it("never proposes a word that was heard when two alignments are equally short", () => {
    expect(read("olma anor", "anor uzum").marks).toEqual([{ word: 0, kind: "skipped" }]);
  });

  it.each(["25", "yigirma besh"])("leaves a number written as digits alone: %s", (number) => {
    expect(read("Bog‘da 25 tup olma bor.", `bog‘da ${number} tup olma bor`).marks).toEqual([]);
  });

  it.each(["5-sinf", "5 sinf", "beshinchi sinf"])("accepts 5-sinf heard as %s", (heard) => {
    expect(read("Men 5-sinf xonasiga kirdim.", `men ${heard} xonasiga kirdim`)).toEqual({
      marks: [],
      lastWord: 3,
    });
  });

  it("leaves a number word alone when it comes back as a digit", () => {
    expect(read("Menda besh olma bor.", "menda 5 olma bor").marks).toEqual([]);
  });

  it.each(["asta-sekin", "asta sekin", "astasekin"])(
    "accepts a hyphenated word heard as %s",
    (heard) => {
      expect(read("U asta-sekin yurdi.", `u ${heard} yurdi`)).toEqual({ marks: [], lastWord: 2 });
      expect(read("U uyga asta-sekin", `u uyga ${heard}`)).toEqual({ marks: [], lastWord: 2 });
    },
  );

  it("still marks a hyphenated word of which one side was misread or left out", () => {
    expect(read("U asta-sekin yurdi.", "u asta sakin yurdi").marks).toEqual([
      { word: 1, kind: "misread", said: "asta-sakin" },
    ]);
    expect(read("U asta-sekin yurdi.", "u asta yurdi").marks).toEqual([
      { word: 1, kind: "misread", said: "asta" },
    ]);
    expect(read("U asta-sekin yurdi va kuldi.", "u yurdi va kuldi").marks).toEqual([
      { word: 1, kind: "skipped" },
    ]);
  });

  it("treats every apostrophe alike, and a missing tutuq belgisi as heard", () => {
    for (const mark of ["'", "`", "‘", "’", "ʻ", "ʼ"]) {
      expect(read("Tog‘ va ma’no.", `tog${mark} va ma${mark}no`).marks).toEqual([]);
    }
    expect(read("Tog‘ va ma’no.", "tog‘ va mano").marks).toEqual([]);
  });
});
