/** "Away today": remembered in this browser by class and day, never in the store. */
import { useCallback, useState } from "react";

import { tashkentDay } from "@/lib/up-next";

export function readAway(key: string, day: string, storage?: Storage): string[] {
  try {
    const saved = JSON.parse((storage ?? window.localStorage).getItem(key) ?? "null");
    return saved?.day === day && Array.isArray(saved.ids) ? saved.ids : [];
  } catch {
    return [];
  }
}

export function useAway(space: string, classId: string) {
  const key = `savod:away:${space}:${classId}`;
  const day = tashkentDay(new Date());
  // Re-read on every change; another class has its own key.
  const [, setVersion] = useState(0);
  const ids = readAway(key, day);
  const write = useCallback(
    (next: string[]) => {
      try {
        window.localStorage.setItem(key, JSON.stringify({ day, ids: next }));
      } catch {
        // Blocked storage: the button then has no effect.
      }
      setVersion((v) => v + 1);
    },
    [key, day],
  );
  return {
    away: new Set(ids),
    markAway: (id: string) => write([...ids, id]),
    bringBack: () => write([]),
  };
}
