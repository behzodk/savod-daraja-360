import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";

import type { Lang } from "./types";

const isLang = (value: unknown): value is Lang => value === "uz" || value === "en";

/** `?lang=` wins over the `lang` cookie; Uzbek is the default. */
export function pickLang(query: string | null, cookieHeader: string | null) {
  const cookie = /(?:^|;\s*)lang=(uz|en)(?=;|$)/.exec(cookieHeader ?? "")?.[1];
  const fromQuery = isLang(query) ? query : null;
  const lang: Lang = fromQuery ?? (isLang(cookie) ? cookie : "uz");
  return { lang, fromQuery };
}

/** The language of this page: decided by the server, then read back from `<html lang>`. */
export const getLang = createIsomorphicFn()
  .server((): Lang => getGlobalStartContext()?.lang ?? "uz")
  .client((): Lang => (document.documentElement.lang === "en" ? "en" : "uz"));
