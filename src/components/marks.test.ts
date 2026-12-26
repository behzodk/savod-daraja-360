import { describe, expect, it } from "vitest";

import { tokenize } from "@/lib/score";
import type { Mark } from "@/lib/types";
import {
  acceptProposal,
  nearestWord,
  setMark,
  setSaid,
  skipSentence,
  tapMark,
  wordInNextLine,
} from "./marks";

describe("marks", () => {
  it("the same pen removes, another pen replaces and keeps what was said", () => {
    let marks: Mark[] = tapMark([], 2, "misread");
    marks = setSaid(marks, 2, "ketganda");
    expect(tapMark(marks, 2, "misread")).toEqual([]);
    expect(tapMark(marks, 2, "self-corrected")).toEqual([
      { word: 2, kind: "self-corrected", said: "ketganda" },
    ]);
    expect(tapMark(marks, 2, "skipped")).toEqual([{ word: 2, kind: "skipped" }]);
  });

  it("keeps one mark per word, in order, and leaves an identical mark alone", () => {
    const marks = setMark(setMark([], 5, "misread"), 1, "skipped");
    expect(marks.map((m) => m.word)).toEqual([1, 5]);
    expect(setMark(marks, 5, "misread")).toBe(marks);
  });

  it("an accepted proposal is flagged, and a change of kind drops the flag", () => {
    const marks = acceptProposal([], { word: 3, kind: "misread", said: "x" });
    expect(marks).toEqual([{ word: 3, kind: "misread", said: "x", fromSpeech: true }]);
    expect(setMark(marks, 3, "self-corrected")[0].fromSpeech).toBeUndefined();
  });

  it("skips to the end of the sentence or the paragraph", () => {
    const tokens = tokenize("Bir ikki uch. To‘rt besh\nolti");
    expect(skipSentence(tokens, [], 1).map((m) => m.word)).toEqual([1, 2]);
    expect(skipSentence(tokens, [], 3).map((m) => m.word)).toEqual([3, 4]);
  });
});

// Two lines of 48px: "aaaa U bbbb" and "cccc dddd".
const box = (left: number, width: number, line: number) => ({
  left,
  right: left + width,
  top: line * 48,
  bottom: line * 48 + 48,
});
const boxes = [box(0, 60, 0), box(70, 8, 0), box(100, 60, 0), box(0, 60, 1), box(70, 60, 1)];

describe("nearestWord", () => {
  it("gives a tap beside a narrow word to it", () => {
    expect(nearestWord(boxes, 82, 10)).toBe(1);
  });
  it("stays on the tapped line and within 24px", () => {
    expect(nearestWord(boxes, 140, 60)).toBe(4);
    expect(nearestWord(boxes, 190, 20)).toBeNull();
    expect(nearestWord(boxes, 30, 200)).toBeNull();
  });
});

describe("wordInNextLine", () => {
  it("moves to the nearest word above or below, or stays", () => {
    expect(wordInNextLine(boxes, 2, 1)).toBe(4);
    expect(wordInNextLine(boxes, 3, -1)).toBe(0);
    expect(wordInNextLine(boxes, 0, -1)).toBe(0);
  });
});
