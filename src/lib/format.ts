import type { Lang, Timestamp } from "./types";

// Own month names: `Intl` differs between server and browser for Uzbek.
const MONTHS = {
  uz: [
    "yanvar",
    "fevral",
    "mart",
    "aprel",
    "may",
    "iyun",
    "iyul",
    "avgust",
    "sentabr",
    "oktabr",
    "noyabr",
    "dekabr",
  ],
  en: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
} as const;
const SHORT = {
  uz: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
} as const;

/** Asia/Tashkent is UTC+5 all year. */
const TASHKENT_OFFSET = 5 * 60 * 60 * 1000;

/** "12-dekabr" / "12 December"; short: "12-dek." / "12 Dec". */
export function formatDate(
  at: Timestamp | Date,
  lang: Lang,
  { short = false, year = false }: { short?: boolean; year?: boolean } = {},
): string {
  const local = new Date(new Date(at).getTime() + TASHKENT_OFFSET);
  const day = local.getUTCDate();
  const month = local.getUTCMonth();
  const y = local.getUTCFullYear();
  if (lang === "en") {
    return `${day} ${(short ? SHORT : MONTHS).en[month]}${year ? ` ${y}` : ""}`;
  }
  const name = short ? `${SHORT.uz[month]}.` : MONTHS.uz[month];
  return `${year ? `${y}-yil ` : ""}${day}-${name}`;
}

// Always rounds down, so 89.9% never prints as 90% beside a "below 90%" finding. The epsilon
// only undoes floating point noise (0.29 * 100 = 28.999999999999996).
const floor = (value: number) => Math.floor(value + 1e-9);

/** A whole percentage from a 0..1 share: "89%". */
export const formatPercent = (share: number): string => `${floor(share * 100)}%`;

/** Words per minute, rounded down. */
export const formatRate = (wcpm: number): string => String(floor(wcpm));

/** Points and seconds: at most one decimal, with a comma in Uzbek ("10,5"). */
export function formatNumber(value: number, lang: Lang): string {
  const text = String(Math.round(value * 10) / 10);
  return lang === "uz" ? text.replace(".", ",") : text;
}

/** Elapsed time, rounded down everywhere, as the running clock shows it. */
export const wholeSeconds = (seconds: number): number => Math.max(0, floor(seconds));

/** "0:42" */
export function formatClock(seconds: number): string {
  const total = wholeSeconds(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
