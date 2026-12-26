import type { Focus, Lang } from "@/lib/types";

export const FOCUSES: Focus[] = ["decoding", "fluency", "comprehension", "independent"];

const NAMES: Record<Focus | "none", [string, string]> = {
  decoding: ["So‘zlarni o‘qish", "Reading words"],
  fluency: ["Ravon o‘qish", "Reading smoothly"],
  comprehension: ["Tushunish", "Understanding"],
  independent: ["Mustaqil o‘qish", "Independent reading"],
  none: ["Xulosa uchun ma’lumot yetmadi", "Not enough to say"],
};

/** Names the next activity, never the child. Used identically everywhere. */
export const focusName = (focus: Focus | null, lang: Lang): string =>
  NAMES[focus ?? "none"][lang === "uz" ? 0 : 1];
