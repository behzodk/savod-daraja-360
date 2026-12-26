/**
 * Moves elements marked `data-flip` from where they were to where they are when `key`
 * changes, so the text is seen to stretch. Positions are layout positions, unaffected by
 * scrolling or by an animation still running. Only translation and, for the yellow of a
 * wait (keys "p…"), scale are animated.
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function measure(root: HTMLElement): Map<string, Box> {
  const boxes = new Map<string, Box>();
  root.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => {
    let x = 0;
    let y = 0;
    for (let at: HTMLElement | null = el; at && at !== root; at = at.offsetParent as HTMLElement) {
      x += at.offsetLeft;
      y += at.offsetTop;
    }
    boxes.set(el.dataset.flip!, { x, y, w: el.offsetWidth, h: el.offsetHeight });
  });
  return boxes;
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The root must be positioned, so that it is the offset parent of what is inside. */
export function useFlip(rootRef: RefObject<HTMLElement | null>, key: string) {
  const seen = useRef<{ key: string; boxes: Map<string, Box> } | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const boxes = measure(root);
    const before = seen.current;
    seen.current = { key, boxes };
    if (!before || before.key === key || prefersReducedMotion()) return;

    root.querySelectorAll<HTMLElement>("[data-flip]").forEach((el) => {
      const id = el.dataset.flip!;
      const from = before.boxes.get(id);
      const to = boxes.get(id);
      if (!from || !to || !to.w) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      let dx = from.x - to.x;
      let dy = from.y - to.y;
      // What is inside a moving word already moves with it.
      const outer = el.parentElement?.closest<HTMLElement>("[data-flip]")?.dataset.flip;
      if (outer && before.boxes.has(outer) && boxes.has(outer)) {
        dx -= before.boxes.get(outer)!.x - boxes.get(outer)!.x;
        dy -= before.boxes.get(outer)!.y - boxes.get(outer)!.y;
      }
      const wait = id.startsWith("p");
      const scale = wait ? ` scale(${from.w / to.w}, ${from.h / to.h})` : "";
      if (!dx && !dy && !wait) return;
      el.animate?.(
        [
          { transformOrigin: "0 0", transform: `translate(${dx}px, ${dy}px)${scale}` },
          { transformOrigin: "0 0", transform: "none" },
        ],
        {
          duration: 420,
          delay: wait ? 80 : 0,
          easing: "cubic-bezier(.2,.8,.2,1)",
          fill: "backwards",
        },
      );
    });
  });

  // A resize or a late font moves words without a render.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (seen.current) seen.current.boxes = measure(root);
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef]);
}
