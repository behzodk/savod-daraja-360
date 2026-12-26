/** A teacher's own text, checked against the limits the stores enforce. */
import { RULE, tokenize } from "@/lib/score";
import { LIMITS, type Grade, type Passage, type Question } from "@/lib/types";

export interface TextValues {
  title: string;
  grade: Grade | null;
  body: string;
  /** One key event per line. */
  events: string;
  questions: Question[];
}

export interface TextErrors {
  title?: "missing";
  grade?: "missing";
  body?: "missing" | "long";
  events?: "many" | "long";
  /** Index of the first bad question. */
  question?: { index: number; why: "missing" | "long" };
  questions?: "many";
}

// Characters as the database counts them.
const length = (text: string) => [...text].length;

export const emptyText = (): TextValues => ({
  title: "",
  grade: null,
  body: "",
  events: "",
  questions: [],
});

export const textValues = (text: Passage): TextValues => ({
  title: text.title,
  grade: text.grade,
  body: text.body,
  events: text.events.join("\n"),
  questions: text.questions,
});

export const wordCount = (body: string): number => tokenize(body).length;

export const isShort = (body: string): boolean => {
  const words = wordCount(body);
  return words > 0 && words < RULE.minWords;
};

const clean = (values: TextValues) => ({
  title: values.title.trim(),
  body: values.body.replace(/\r\n?/g, "\n").trim(),
  events: values.events
    .split(/\r\n|\r|\n/)
    .map((e) => e.trim())
    .filter(Boolean),
});

/** Either the errors to show, or the text to save. Empty question rows are dropped. */
export function checkText(
  values: TextValues,
  id: string,
): { errors: TextErrors; text?: undefined } | { errors?: undefined; text: Passage } {
  const { title, body, events } = clean(values);
  const errors: TextErrors = {};
  if (!title || length(title) > LIMITS.title) errors.title = "missing";
  if (!values.grade) errors.grade = "missing";
  if (!wordCount(body)) errors.body = "missing";
  else if (length(body) > LIMITS.body) errors.body = "long";
  if (events.length > LIMITS.events) errors.events = "many";
  else if (events.some((e) => length(e) > LIMITS.line)) errors.events = "long";

  const questions: Question[] = [];
  values.questions.forEach((q, index) => {
    const ask = q.ask.trim();
    const answer = q.answer.trim();
    if (!ask && !answer) return;
    if (!ask) errors.question ??= { index, why: "missing" };
    if (length(ask) > LIMITS.line || length(answer) > LIMITS.line) {
      errors.question ??= { index, why: "long" };
    }
    questions.push({ ask, answer, kind: q.kind });
  });
  if (questions.length > LIMITS.questions) errors.questions = "many";

  if (Object.keys(errors).length || !values.grade) return { errors };
  return { text: { id, title, grade: values.grade, body, events, questions } };
}
