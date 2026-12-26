/** The sentences of design.md 5.8: what the result says, and why. */
import { formatNumber, formatPercent, formatRate } from "@/lib/format";
import { RULE } from "@/lib/score";
import type { Caution, FocusReason, Lang, Score } from "@/lib/types";

export function findingTitle(reason: FocusReason, lang: Lang): string {
  const titles: Record<FocusReason, [string, string]> = {
    "accuracy-low": [
      "Hozir so‘zlarni to‘g‘ri o‘qish ustida ishlash kerak",
      "Reading the words correctly comes first",
    ],
    "accuracy-borderline-and-slow": [
      "So‘zlarni tanish hali ko‘p kuch olyapti",
      "Recognising words still takes a lot of effort",
    ],
    "accuracy-borderline": [
      "So‘zlarni aniqroq o‘qish ustida ishlang",
      "Work on reading the words more exactly",
    ],
    "rate-below-target": [
      "So‘zlarni to‘g‘ri o‘qiydi, endi ravonlik kerak",
      "The words are right; now they need to flow",
    ],
    "comprehension-low": [
      "Matnni o‘qiydi, lekin mazmuni to‘liq yetib bormayapti",
      "Reads the text, but the meaning is not fully getting through",
    ],
    "all-met": ["Bu matnni mustaqil o‘qiy oladi", "Can read this text independently"],
    "nothing-read": NOT_ENOUGH,
    "too-few-words": NOT_ENOUGH,
    "no-time": NOT_ENOUGH,
    "time-implausible": NOT_ENOUGH,
    "no-target": NOT_ENOUGH,
    "comprehension-skipped": UNCHECKED,
    "comprehension-too-little": UNCHECKED,
    "text-unfinished": UNCHECKED,
  };
  return titles[reason][lang === "uz" ? 0 : 1];
}

const NOT_ENOUGH: [string, string] = ["Xulosa uchun ma’lumot yetmadi", "Not enough to say"];
const UNCHECKED: [string, string] = [
  "O‘qishi yaxshi, tushunishi hali noma’lum",
  "The reading is fine; understanding is not yet known",
];

const CAUTIONS: Record<Caution | "nothing-read", [string, string]> = {
  "nothing-read": [
    "Birorta so‘z o‘qilmadi. Osonroq matn bilan yana urinib ko‘ring.",
    "No words were read. Try again with an easier text.",
  ],
  "too-few-words": [
    "Bola juda oz so‘z o‘qidi. Uzunroq yoki osonroq matn bilan yana tinglang.",
    "Too few words were read. Listen again with a longer or easier text.",
  ],
  "no-time": [
    "Vaqt o‘lchanmagan, shuning uchun ravonlik haqida aytib bo‘lmaydi.",
    "The reading was not timed, so nothing can be said about pace.",
  ],
  "time-implausible": [
    "O‘qish vaqti haqiqatga to‘g‘ri kelmaydi. Vaqtni tekshirib, tuzating.",
    "The reading time does not look possible. Check it and correct it.",
  ],
  "no-target": [
    "Sinf uchun maqsad qo‘yilmagan, shuning uchun ravonlik baholanmadi.",
    "The class has no target, so pace was not judged.",
  ],
  "comprehension-skipped": [
    "Hikoya va savollar so‘ralmagan.",
    "The retelling and questions were not asked.",
  ],
  "comprehension-too-little": ["Savollar juda oz so‘ralgan.", "Too few questions were asked."],
  "text-unfinished": [
    "Bola matnni oxirigacha o‘qimagan, shuning uchun hikoyani baholab bo‘lmaydi.",
    "The child did not finish the text, so the retelling cannot be judged.",
  ],
};

export const cautionText = (caution: Caution, lang: Lang): string =>
  CAUTIONS[caution][lang === "uz" ? 0 : 1];

/** Why the finding says what it says, with the numbers from the same result. */
export function findingWhy(score: Score, targetWcpm: number | null, lang: Lang): string {
  const t = (uz: string, en: string) => (lang === "uz" ? uz : en);
  const accuracy = score.accuracy === null ? "" : formatPercent(score.accuracy);
  const rate = score.wcpm === null ? "" : formatRate(score.wcpm);
  const min = formatPercent(RULE.accuracyLow);
  const secure = formatPercent(RULE.accuracySecure);
  const { wordsRead: n, errors: e, reason } = score;
  switch (reason) {
    case "accuracy-low":
      return t(
        `${n} so‘zdan ${e} tasi xato o‘qildi yoki tashlab ketildi. Aniqlik ${accuracy}, chegara esa ${min}. So‘zlar qiynayotganda tezlik va tushunishga xulosa chiqarishga erta.`,
        `${e} of ${n} words were misread or skipped. Accuracy is ${accuracy} and the threshold is ${min}. While the words are hard, it is too early to judge speed or understanding.`,
      );
    case "accuracy-borderline-and-slow":
      return t(
        `Aniqlik ${accuracy}, bir daqiqada ${rate} ta to‘g‘ri so‘z. Xato ham bor, o‘qish ham maqsaddan sekin, shuning uchun avval so‘zlardan boshlang.`,
        `Accuracy is ${accuracy} with ${rate} correct words a minute. There are errors and the pace is below target, so start with the words.`,
      );
    case "accuracy-borderline":
      // Pace and understanding are mentioned only when both were measured.
      return (
        t(
          `Aniqlik ${accuracy}. Mustaqil o‘qish uchun ${secure} kerak.`,
          `Accuracy is ${accuracy}; independent reading needs ${secure}.`,
        ) +
        (score.cautions.length > 0
          ? ""
          : t(
              " Tezligi va tushunishi hozir asosiy muammo emas.",
              " Pace and understanding are not the main problem now.",
            ))
      );
    case "rate-below-target":
      return t(
        `Bir daqiqada ${rate} ta to‘g‘ri so‘z o‘qidi. Siz qo‘ygan maqsad ${targetWcpm} ta.`,
        `They read ${rate} correct words in a minute. Your target is ${targetWcpm}.`,
      );
    case "comprehension-low": {
      const points = formatNumber(score.comprehensionPoints, lang);
      const possible = score.comprehensionPossible;
      return t(
        `So‘zlarni yetarlicha to‘g‘ri o‘qidi (${accuracy}), ammo hikoya va savollardan ${possible} balldan ${points} ball oldi.`,
        `The words were read accurately enough (${accuracy}), but the retelling and questions earned ${points} of ${possible} points.`,
      );
    }
    case "all-met":
      return t(
        "To‘g‘ri, ravon va tushunib o‘qidi. Keyingi safar qiyinroq matn bering.",
        "Read correctly, smoothly and with understanding. Give a harder text next time.",
      );
    default:
      return CAUTIONS[reason][lang === "uz" ? 0 : 1];
  }
}
