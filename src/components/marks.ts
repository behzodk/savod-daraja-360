/** Pure operations behind MarkedPassage, PenBar and WordStrip. */
import type { Token } from "@/lib/score";
import type { Mark, MarkKind, ProposedMark } from "@/lib/types";

type T = (uz: string, en: string) => string;

export function markName(kind: MarkKind, t: T): string {
  if (kind === "misread") return t("xato o‘qidi", "misread");
  if (kind === "skipped") return t("tashlab ketdi", "skipped");
  return t("o‘zi tuzatdi", "self-corrected");
}

export const findMark = (marks: Mark[], word: number) => marks.find((m) => m.word === word);

export const removeMark = (marks: Mark[], word: number) => marks.filter((m) => m.word !== word);

/**
 * One mark per word, in word order. A new kind is the teacher's own mark, so `fromSpeech` is
 * dropped; `said` survives between the two kinds that carry it.
 */
export function setMark(marks: Mark[], word: number, kind: MarkKind): Mark[] {
  const old = findMark(marks, word);
  if (old?.kind === kind) return marks;
  const mark: Mark = { word, kind };
  if (old?.said && kind !== "skipped") mark.said = old.said;
  return [...removeMark(marks, word), mark].sort((a, b) => a.word - b.word);
}

/** A tap with a pen: the same pen removes the mark, another pen replaces it. */
export function tapMark(marks: Mark[], word: number, pen: MarkKind): Mark[] {
  return findMark(marks, word)?.kind === pen ? removeMark(marks, word) : setMark(marks, word, pen);
}

export function setSaid(marks: Mark[], word: number, said: string): Mark[] {
  return marks.map((m) => {
    if (m.word !== word || m.kind === "skipped") return m;
    const next: Mark = { ...m };
    delete next.fromSpeech;
    if (said) next.said = said;
    else delete next.said;
    return next;
  });
}

export function acceptProposal(marks: Mark[], p: ProposedMark): Mark[] {
  const mark: Mark = { word: p.word, kind: p.kind, fromSpeech: true };
  if (p.said && p.kind === "misread") mark.said = p.said;
  return [...removeMark(marks, p.word), mark].sort((a, b) => a.word - b.word);
}

/** Marks from `word` to the end of its sentence as skipped. */
export function skipSentence(tokens: Token[], marks: Mark[], word: number): Mark[] {
  let next = marks;
  for (let i = word; i < tokens.length; i++) {
    next = setMark(next, i, "skipped");
    if (/[.!?…]/.test(tokens[i].after) || tokens[i + 1]?.paragraph !== tokens[i].paragraph) break;
  }
  return next;
}

// ---------------------------------------------------------------- geometry

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** How far from a word a tap still counts as a tap on it. */
export const REACH = 24;

/** The word on the tapped line that is nearest to the point, up to `REACH` pixels away. */
export function nearestWord(boxes: Box[], x: number, y: number): number | null {
  let best: number | null = null;
  let bestDistance = REACH;
  boxes.forEach((box, i) => {
    if (y < box.top || y > box.bottom) return;
    const distance = Math.max(box.left - x, x - box.right, 0);
    if (distance <= bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

/** The nearest word on the line above (-1) or below (1); the same word when there is none. */
export function wordInNextLine(boxes: Box[], from: number, direction: 1 | -1): number {
  const center = (b: Box) => ({ x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 });
  const start = center(boxes[from]);
  const half = (boxes[from].bottom - boxes[from].top) / 2;
  const others = boxes
    .map((box, i) => ({ i, ...center(box) }))
    .filter((b) => (b.y - start.y) * direction > half);
  if (others.length === 0) return from;
  const lineY = others.reduce((a, b) => ((b.y - a) * direction < 0 ? b.y : a), others[0].y);
  return others
    .filter((b) => Math.abs(b.y - lineY) <= half)
    .reduce((a, b) => (Math.abs(b.x - start.x) < Math.abs(a.x - start.x) ? b : a)).i;
}
