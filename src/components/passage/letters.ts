/** Small pure facts about words, shared by every view of a passage. */
import { normalizeWord, tokenize, type Token } from "@/lib/score";

export type Lens = "words" | "rhythm" | "meaning";

export const LENSES: Lens[] = ["words", "rhythm", "meaning"];

/** One stroke is a fifth of a second, everywhere. */
export const STROKE_SECONDS = 0.2;

export function strokeCount(seconds: number): number {
  // Multiplied, not divided: 0.3 / 0.2 is 1.4999999999999998.
  return Math.max(1, Math.round(seconds * (1 / STROKE_SECONDS)));
}

const sameLetter = (a: string, b: string) => normalizeWord(a) === normalizeWord(b);

/** Where the word said parts from the word written: their longest common start. */
export function splitSaid(
  word: string,
  said: string,
): { shared: string; expected: string; said: string } {
  let at = 0;
  while (at < word.length && at < said.length && sameLetter(word[at], said[at])) at++;
  return { shared: word.slice(0, at), expected: word.slice(at), said: said.slice(at) };
}

/**
 * What was said, cut around the letters that differ: "avtokus" for "avtobus" is avto|k|us.
 * Letters left out leave nothing to point at, so everything after the gap is pointed at.
 */
export function differing(word: string, said: string): [string, string, string] {
  const split = splitSaid(word, said);
  let tail = 0;
  while (
    tail < Math.min(split.expected.length, split.said.length) &&
    sameLetter(split.expected.at(-1 - tail)!, split.said.at(-1 - tail)!)
  ) {
    tail++;
  }
  if (tail === split.said.length) tail = 0;
  const end = said.length - tail;
  return [
    said.slice(0, said.length - split.said.length),
    said.slice(said.length - split.said.length, end),
    said.slice(end),
  ];
}

/** The zero-based sentence of every word. A paragraph break also ends a sentence. */
export function sentenceOf(tokens: Token[]): number[] {
  let sentence = 0;
  return tokens.map((token, i) => {
    const before = tokens[i - 1];
    if (before && (/[.!?…]/.test(before.after) || before.paragraph !== token.paragraph)) sentence++;
    return sentence;
  });
}

/** Letters that fit a line, and lines that fit the page. */
const LINE = 30;
export const THUMB_LINES = 8;

export interface ThumbWord {
  word: number;
  x: number;
  line: number;
  width: number;
}

/** Words as bars as long as they are, wrapped like text; what passes the page is cut. */
export function layoutThumb(body: string): ThumbWord[] {
  const words: ThumbWord[] = [];
  let x = 0;
  let line = 0;
  let paragraph = 0;
  for (const [word, token] of tokenize(body).entries()) {
    const width = Math.min(LINE, token.text.length);
    if (x > 0 && (x + width > LINE || token.paragraph !== paragraph)) {
      x = 0;
      line++;
    }
    if (line >= THUMB_LINES) break;
    paragraph = token.paragraph;
    words.push({ word, x, line, width });
    x += width + 1;
  }
  return words;
}
