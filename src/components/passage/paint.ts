/** Puts a moment of the replay onto the page, by hand, so that React renders nothing. */
import type { ReplayState } from "./useReplay";

export function paint(root: HTMLElement, { time, active }: ReplayState, still: boolean) {
  root.querySelectorAll<HTMLElement>("[data-start]").forEach((el) => {
    const now = !active
      ? undefined
      : time < Number(el.dataset.start)
        ? "next"
        : time < Number(el.dataset.end)
          ? "now"
          : "past";
    if (el.dataset.now === now) return;
    if (now) el.dataset.now = now;
    else delete el.dataset.now;
  });
  // Strokes and the dots of a wait appear one at a time, as long as the child took.
  root.querySelectorAll<HTMLElement>("[data-from]").forEach((el) => {
    const marks = el.hasAttribute("data-n") ? el : el.querySelector<HTMLElement>("[data-n]");
    if (!marks) return;
    const n = Number(marks.dataset.n);
    const from = Number(el.dataset.from);
    const to = Number(el.dataset.to);
    const share = (time - from) / (to - from || 1);
    const done = !active || still ? n : Math.floor(Math.min(1, Math.max(0, share)) * n);
    const clip =
      done >= n
        ? ""
        : done === 0
          ? "inset(0 100% 0 0)"
          : `inset(-3px calc(var(--pitch) * ${n - done} + 1px) -3px -3px)`;
    if (marks.style.clipPath !== clip) marks.style.clipPath = clip;
  });
}
