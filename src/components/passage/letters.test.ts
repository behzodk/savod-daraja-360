import { describe, expect, it } from "vitest";

import { differing, layoutThumb, sentenceOf, splitSaid, strokeCount, THUMB_LINES } from "./letters";
import { tokenize } from "@/lib/score";
import { TEST_PASSAGE, testReading } from "@/lib/test-reading";

describe("strokes", () => {
  it("is one stroke for every fifth of a second, and at least one", () => {
    expect([0, 0.06, 0.29, 0.3, 0.5, 1, 4.22, 10].map(strokeCount)).toEqual([
      1, 1, 1, 2, 3, 5, 21, 50,
    ]);
  });
});

describe("splitSaid", () => {
  const words = tokenize(TEST_PASSAGE.body);
  const errors = testReading("errors").marks.filter((m) => m.kind === "misread");

  it("parts the three misreadings of the test recording where they part", () => {
    expect(errors.map((m) => splitSaid(words[m.word].text, m.said!))).toEqual([
      { shared: "ket", expected: "ayotganda", said: "ganda" },
      { shared: "avtobus", expected: "", said: "ni" },
      { shared: "sumka", expected: "sini", said: "ni" },
    ]);
  });

  it("ignores case and the kind of apostrophe", () => {
    expect(splitSaid("Bo‘ldi", "bo'lib")).toEqual({ shared: "Bo‘l", expected: "di", said: "ib" });
  });
});

describe("differing", () => {
  it("points only at the letters that differ", () => {
    expect(differing("avtobus", "avtokus")).toEqual(["avto", "k", "us"]);
    expect(differing("sumkasini", "sunkasini")).toEqual(["su", "n", "kasini"]);
    expect(differing("avtobus", "avtobusni")).toEqual(["avtobus", "ni", ""]);
  });
  it("points at what follows when letters were left out", () => {
    expect(differing("ketayotganda", "ketganda")).toEqual(["ket", "ganda", ""]);
    expect(differing("sumkasini", "sumkani")).toEqual(["sumka", "ni", ""]);
  });
  it("always gives back the whole word", () => {
    for (const said of ["", "a", "avtobus", "bus", "xyz"])
      expect(differing("avtobus", said).join("")).toBe(said);
  });
});

describe("sentenceOf", () => {
  it("counts sentences, and a new paragraph starts one", () => {
    expect(sentenceOf(tokenize("Bir. Ikki! Uch\nto‘rt?"))).toEqual([0, 1, 2, 3]);
    expect(sentenceOf(tokenize(TEST_PASSAGE.body)).at(-1)).toBe(4);
  });
});

describe("layoutThumb", () => {
  it("wraps words like text and cuts after the last line", () => {
    const words = layoutThumb("so‘z ".repeat(200));
    expect(Math.max(...words.map((w) => w.line))).toBe(THUMB_LINES - 1);
    expect(words.every((w) => w.x + w.width <= 30)).toBe(true);
  });
});
