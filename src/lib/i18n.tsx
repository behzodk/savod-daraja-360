import { useRouter } from "@tanstack/react-router";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";

import type { Lang } from "./types";

interface LangValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangValue | null>(null);

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const router = useRouter();
  const setLang = useCallback(
    (next: Lang) => {
      document.cookie = `lang=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
      document.documentElement.lang = next;
      // No reload: a recording may be held in memory.
      void router.invalidate();
    },
    [router],
  );
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangValue {
  const value = useContext(LangContext);
  if (!value) throw new Error("useLang needs a LangProvider");
  return value;
}

export function useT(): (uz: string, en: string) => string {
  const { lang } = useLang();
  return useCallback((uz: string, en: string) => (lang === "en" ? en : uz), [lang]);
}
