/**
 * Which sentences (zero-based, as `sentenceOf` counts them) carry each event of a text whose
 * words we know. Written by reading the texts; a teacher's own text gets no guess.
 */
import { builtinPassages } from "./content";
import { TEST_PASSAGE } from "./test-reading";
import type { Passage } from "./types";

export const EVENT_SENTENCES: Record<string, number[][]> = {
  "lola-mushuk": [[2], [3, 4], [6], [7], [8]],
  "nodir-olma": [[1], [3], [4], [5], [6], [7]],
  "zilola-qorbobo": [[0], [2], [4], [5], [7]],
  akmal: [[1], [2, 3], [4], [5], [6], [7]],
  "madina-joja": [[0, 1], [3, 4], [6], [8], [8], [9]],
  "temur-lift": [[1], [2], [3, 4, 5], [6], [7], [8]],
  nihol: [[1], [3], [4, 5], [6], [9], [10]],
  "jamshid-qayiq": [[0], [3], [4], [7], [8], [11]],
  "nargiza-surat": [[0], [1], [3], [4], [5], [8]],
  kalit: [[0], [2, 3], [4], [6, 7], [8, 9], [10]],
  "zuhra-pilla": [[0], [2], [5], [6], [8, 9], [12, 13]],
  "farrux-velosiped": [[3], [4], [5], [8], [9], [11]],
  landing: [[0], [1], [2], [2], [3], [4]],
};

/** null when the saved text is not word for word the one the map was written for. */
export function eventSentences(passage: Passage): number[][] | null {
  const known = [...builtinPassages, TEST_PASSAGE].find((p) => p.id === passage.id);
  return known?.body === passage.body ? EVENT_SENTENCES[passage.id] : null;
}
