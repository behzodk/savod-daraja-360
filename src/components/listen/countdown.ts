import { useCallback, useEffect, useRef, useState } from "react";

export const COUNT_FROM = 3;
/** The cover swings open this long; the text can be read well before it ends. */
export const OPEN_MS = 640;

/**
 * Three seconds before the reading. `count` is the number being written, null when idle.
 * Nothing is measured here: the clock and the recording start in `onZero`.
 */
export function useCountdown(onZero: () => void) {
  const [count, setCount] = useState<number | null>(null);
  const zero = useRef(onZero);
  zero.current = onZero;

  const begin = useCallback(() => setCount(COUNT_FROM), []);
  const cancel = useCallback(() => setCount(null), []);

  useEffect(() => {
    if (!count) return;
    const timer = window.setTimeout(() => {
      setCount(count - 1);
      if (count === 1) zero.current();
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [count]);

  // Nobody is watching a hidden page: the child gets the whole countdown again.
  const counting = count !== null && count > 0;
  useEffect(() => {
    if (!counting) return;
    const hidden = () => document.hidden && cancel();
    document.addEventListener("visibilitychange", hidden);
    return () => document.removeEventListener("visibilitychange", hidden);
  }, [counting, cancel]);

  return { count, counting, begin, cancel };
}
