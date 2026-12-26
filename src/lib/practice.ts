/** Missed words as practice words: written small, unless the word is a name. */
import { normalizeWord, tokenize, type Token } from "./score";
import type { MissedWord, Passage } from "./types";

/** Possessive, then case: "Lolaning" is "Lola", "Buvining" is "Buvi". */
const ENDING = /^(lar)?(im|ing|i|si|imiz|ingiz)?(ning|ni|ga|ka|qa|da|dan)?$/;

/** The same word, with or without an ending. Short words take none: "u" is not in "ular". */
const sameWord = (a: string, b: string) => {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length < 4
    ? short === long
    : long.startsWith(short) && ENDING.test(long.slice(short.length));
};

const isCapital = (word: string) => word[0] !== word[0].toLowerCase();

const startsSentence = (tokens: Token[], i: number) =>
  i === 0 ||
  tokens[i].paragraph !== tokens[i - 1].paragraph ||
  /[.!?…]/.test(tokens[i - 1].after + tokens[i].before);

/**
 * The passage itself says what is a name: it is capitalised in the middle of a sentence
 * (in the text, title, events or questions), or it opens two sentences of the text and is
 * never written small anywhere.
 */
function isName(passage: Passage, word: string): boolean {
  const key = normalizeWord(word);
  // "U" is the pronoun.
  if (key.length < 2) return false;
  const texts = [
    passage.body,
    passage.title,
    ...passage.events,
    ...passage.questions.flatMap((q) => [q.ask, q.answer]),
  ].map(tokenize);
  let small = false;
  let openings = 0;
  for (const [t, tokens] of texts.entries()) {
    for (const [i, token] of tokens.entries()) {
      if (!sameWord(key, normalizeWord(token.text))) continue;
      if (!isCapital(token.text)) small = true;
      else if (!startsSentence(tokens, i)) return true;
      // Only the text itself: events and questions repeat their first words.
      else if (t === 0) openings++;
    }
  }
  return !small && openings > 1;
}

/**
 * A capital is dropped only from a word that opens a sentence and is not a name. A word
 * seen once, at the start of a sentence, is taken for an ordinary word ("Uchinchi").
 */
export function practiceWords(passage: Passage, missed: MissedWord[]): string[] {
  const tokens = tokenize(passage.body);
  return missed.map(({ word, text }) =>
    tokens[word] && startsSentence(tokens, word) && !isName(passage, text)
      ? text.toLowerCase()
      : text,
  );
}
