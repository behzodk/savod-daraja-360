import { useRef, useState } from "react";

import type { Mark } from "@/lib/types";

const shape = (marks: Mark[]) => marks.map((m) => `${m.word}:${m.kind}`).join();

/** Undo for marks. Typing what the child said is not a step of its own. */
export function useMarkHistory(marks: Mark[], onMarks: (marks: Mark[]) => void) {
  const past = useRef<Mark[][]>([]);
  const [size, setSize] = useState(0);
  return {
    change(next: Mark[]) {
      if (shape(next) !== shape(marks)) {
        past.current.push(marks);
        setSize(past.current.length);
      }
      onMarks(next);
    },
    undo:
      size > 0
        ? () => {
            const previous = past.current.pop();
            setSize(past.current.length);
            if (previous) onMarks(previous);
          }
        : undefined,
  };
}
