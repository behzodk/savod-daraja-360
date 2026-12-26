/**
 * The one text we have real speech-service responses for: a computer voice, not a child,
 * reading it in several ways. The landing page and the sample class are built from these.
 * The text is kept here, not in content.ts, so that edits there cannot shift word indexes.
 */
import fixture from "./fixtures/speech-real.json";
import { tokenize } from "./score";
import { alignReading, speechOf, type ReadingAlignment } from "./timing";
import type { Passage, Speech } from "./types";

export const TEST_PASSAGE: Passage = {
  id: "landing",
  title: "Akmal",
  grade: 3,
  body: "Akmal maktabga ketayotganda daftarini uyda qoldirganini esladi. U tezda ortiga qaytdi. Daftarini olib chiqquncha avtobus ketib qoldi. Akmal maktabga piyoda borishga majbur bo‘ldi. Ertasi kuni u sumkasini uydan chiqishdan oldin tekshirdi.",
  events: [
    "Akmal daftari uyda qolganini esladi",
    "Uyga qaytdi",
    "Daftarini oldi",
    "Avtobus ketib qoldi",
    "Maktabga piyoda bordi",
    "Ertasi kuni sumkasini tekshirdi",
  ],
  questions: [
    { ask: "Akmal nimani unutdi?", answer: "Daftarini", kind: "literal" },
    { ask: "Nega piyoda bordi?", answer: "Avtobus ketib qolgani uchun", kind: "inference" },
    { ask: "Nega sumkasini tekshirdi?", answer: "Yana unutmaslik uchun", kind: "inference" },
  ],
};

export type TestReadingName = keyof typeof fixture.readings;

export interface TestReading extends ReadingAlignment {
  speech?: Speech;
}

/** The recorded response, put through the same code as a real recording. */
export function testReading(name: TestReadingName): TestReading {
  const alignment = alignReading(tokenize(TEST_PASSAGE.body), fixture.readings[name].words);
  return { ...alignment, speech: speechOf("scribe_v1", alignment) };
}
