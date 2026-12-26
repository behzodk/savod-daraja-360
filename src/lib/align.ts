import { normalizeWord, tokenize, type Token } from "./score";
import { isSpokenWord } from "./speech";
import { LIMITS, type ProposedMark } from "./types";

/** Below this share of matched words the recording is not evidence about the reading. */
export const MIN_MATCH = 0.4;

export interface Proposal {
  marks: ProposedMark[];
  /** The last word the recording could be compared with; null when too little matched. */
  lastWord: number | null;
}

/** A heard word, or one side of a hyphenated one, and where it was put. */
export interface Said {
  /** Index in the heard list. */
  heard: number;
  text: string;
  key: string;
  /** The passage word it was set against; null for a repeat or an extra word. */
  token: number | null;
  /** The key of the passage word or side it was set against. */
  expected: string | null;
}

/** A word, or one side of a hyphenated word. */
interface Part {
  key: string;
  token: number;
}

// Uzbek numbers, plain, ordinal or counted.
const NUMBER =
  /^(nol|bir|ikki|uch|to'rt|besh|olti|yetti|sakkiz|to'qqiz|o'n|yigirma|o'ttiz|qirq|ellik|oltmish|yetmish|sakson|to'qson|yuz|ming|million)(inchi|nchi|ta)?$/;
const DIGIT = /\d/;

/** The tutuq belgisi is often left out when speech is written down; o‘ and g‘ keep theirs. */
const key = (word: string) => normalizeWord(word).replace(/(^|[^og])'/g, "$1");

export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1), row[j] + 1, next[j - 1] + 1);
    }
    row = next;
  }
  return row[b.length];
}

/** One edit; a match takes 1 off, so of two equally short readings the one with more matches wins. */
const EDIT = 1000;

/**
 * Compares what was heard with the passage (edit distance over words). Repeated and extra
 * words are ignored; words after the last one heard are unread, not skipped. Numbers may be
 * written down as digits or as words, so a proposal is never made where that could be why.
 * `said` keeps track of where every heard word went; `passage` is the words and sides compared.
 */
export function align(
  tokens: Token[],
  heard: string[],
): Proposal & { said: Said[]; passage: string[] } {
  const parts: Part[] = tokens.flatMap((token, index) =>
    key(token.text)
      .split("-")
      .map((part) => ({ key: part, token: index })),
  );
  // A hyphenated word written down as one: asta-sekin as astasekin.
  const joined = new Map<string, string[]>();
  for (const token of tokens) {
    const sides = token.text.split(/[-‐‑]/);
    if (sides.length > 1) joined.set(key(sides.join("")), sides);
  }
  const said: Said[] = heard.flatMap((word, index) =>
    (isSpokenWord(word) ? tokenize(word) : [])
      .flatMap((token) => joined.get(key(token.text)) ?? token.text.split(/[-‐‑]/))
      .map((text) => ({ heard: index, text, key: key(text), token: null, expected: null })),
  );
  const a = parts.map((part) => part.key);
  const b = said.map((item) => item.key);
  const n = a.length;
  const m = b.length;
  const digits = b.some((word) => DIGIT.test(word));
  const unsure = (word: string) => DIGIT.test(word) || (digits && NUMBER.test(word));
  const same = (i: number, j: number) => a[i] === b[j];
  const either = (i: number, j: number) => DIGIT.test(a[i]) || DIGIT.test(b[j]);
  const diagonal = (i: number, j: number) => (same(i, j) ? -1 : either(i, j) ? 0 : EDIT);

  const cost = Array.from({ length: n + 1 }, (_, i) => {
    const row = new Array<number>(m + 1).fill(0);
    row[0] = i * EDIT;
    return row;
  });
  for (let j = 0; j <= m; j++) cost[0][j] = j * EDIT;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j - 1] + diagonal(i - 1, j - 1),
        cost[i - 1][j] + EDIT,
        cost[i][j - 1] + EDIT,
      );
    }
  }

  // The child may have stopped early: end where the whole recording fits best.
  let i = 0;
  for (let end = 1; end <= n; end++) if (cost[end][m] < cost[i][m]) i = end;

  /** What became of each part: the index in `said` of the word heard for it, or null. */
  const found = new Map<number, number | null>();
  let j = m;
  let last: { i: number; j: number } | null = null;
  let matched = 0;
  while (i > 0) {
    if (j > 0 && cost[i][j] === cost[i - 1][j - 1] + diagonal(i - 1, j - 1)) {
      if (same(i - 1, j - 1)) {
        last ??= { i: i - 1, j: j - 1 };
        matched++;
      }
      // A word said twice, set against a word that was never said, is a repetition.
      const repeated = !same(i - 1, j - 1) && (b[j - 2] === b[j - 1] || b[j] === b[j - 1]);
      found.set(i - 1, repeated ? null : j - 1);
      i--;
      j--;
    } else if (cost[i][j] === cost[i - 1][j] + EDIT) {
      found.set(i - 1, null);
      i--;
    } else {
      j--;
    }
  }

  if (last === null || matched / (last.i + 1) < MIN_MATCH) {
    return { marks: [], lastWord: null, said, passage: a };
  }

  // Misread words at the very end match nothing after them. Take them only while what was
  // heard looks like the next word, so that talk after the reading proposes nothing.
  let end = last.i;
  for (let k = 1; last.i + k < n && last.j + k < m; k++) {
    const word = a[last.i + k];
    const next = b[last.j + k];
    if (unsure(word) || next === a[last.i + k - 1]) break;
    if (distance(word, next) > Math.max(word.length, next.length) / 2) break;
    end = last.i + k;
    found.set(end, last.j + k);
  }
  const lastWord = parts[end].token;
  for (const [part, at] of found) {
    if (at === null || parts[part].token > lastWord) continue;
    said[at].token = parts[part].token;
    said[at].expected = a[part];
  }

  const marks: ProposedMark[] = [];
  for (let word = 0; word <= lastWord; word++) {
    const own = parts.flatMap((part, index) => (part.token === word ? [index] : []));
    const sure = own.filter((index) => !unsure(a[index]) && found.has(index));
    const at = (index: number) => found.get(index) ?? null;
    if (!sure.some((index) => at(index) === null || b[at(index)!] !== a[index])) continue;
    const spoken = own
      .flatMap((index) => (at(index) === null ? [] : said[at(index)!].text))
      .join("-");
    marks.push(
      spoken
        ? { word, kind: "misread", said: spoken.slice(0, LIMITS.said) }
        : { word, kind: "skipped" },
    );
  }
  return { marks, lastWord, said, passage: a };
}
