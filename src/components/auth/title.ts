import type { Lang } from "@/lib/types";

/** `<title>` for the auth and privacy pages. */
export const pageTitle = (lang: Lang, uz: string, en: string) => ({
  meta: [{ title: `${lang === "en" ? en : uz} | Savod360` }],
});
