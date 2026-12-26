import { normalizeWord } from "@/lib/score";

const key = (text: string) => text.trim().split(/\s+/).map(normalizeWord).join(" ");

/** A typed confirmation: case, spacing and apostrophe variant do not matter; empty never matches. */
export const sameTyped = (typed: string, expected: string): boolean =>
  key(expected) !== "" && key(typed) === key(expected);
