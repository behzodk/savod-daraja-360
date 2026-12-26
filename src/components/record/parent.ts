/** What a parent is told about one reading. Uzbek only, and no figures to judge a child by. */
import { uniqueWords } from "@/components/ActivitySteps";
import { verdict } from "@/components/record/record";
import { practiceWords } from "@/lib/practice";
import { score, speakingSpan } from "@/lib/score";
import type { Assessment, Focus } from "@/lib/types";

const MAX_WORDS = 5;

/** What a parent can do tonight, in one or two sentences. */
export function tonight(focus: Focus | null, name: string): string {
  switch (focus) {
    case "decoding":
      return `Mana shu so‘zlarni birga o‘qing: avval siz, keyin ${name}. Shoshirmang.`;
    case "fluency":
      return `Shu matnni avval siz o‘qib bering, keyin ${name} o‘qisin.`;
    case "comprehension":
      return "Kechki ovqatda so‘rang: “Hikoyada nima bo‘ldi? Nega shunday bo‘ldi?”";
    case "independent":
      return `${name}dan yoqtirgan kitobidan bir bet o‘qib berishini so‘rang.`;
    default:
      return "Bugun xulosa chiqarishga ma’lumot yetmadi. Matnni birga yana bir marta o‘qing.";
  }
}

/** Everything a parent is told about one reading. Uzbek, no figures to judge a child by. */
export function parentStory(name: string, assessment: Assessment) {
  const result = verdict(score(assessment));
  const implausible = result.reason === "time-implausible";
  const speech = implausible ? undefined : assessment.speech;
  const timed = !!speech && speakingSpan(speech.timings) !== null;
  const corrected = implausible
    ? 0
    : assessment.marks.filter((m) => m.kind === "self-corrected" && m.word < result.wordsRead)
        .length;
  const told = assessment.retell?.filter(Boolean).length ?? 0;
  const facts = [
    timed &&
      speech.pauses.some((p) => p.beforeWord < result.wordsRead) &&
      "Sariq joylarda to‘xtab, keyin davom etdi.",
    corrected > 0 && `${corrected} ta xatosini o‘zi sezib tuzatdi.`,
    told > 0 && `Hikoyadan ${told} ta voqeani aytib berdi.`,
  ].filter((fact): fact is string => !!fact);
  const words =
    result.focus === "decoding"
      ? uniqueWords(practiceWords(assessment.passage, result.missed)).slice(0, MAX_WORDS)
      : [];
  // The drawings on the page, said in words for someone who has never seen them.
  const key = timed
    ? "So‘z ostidagi chiziqchalar qancha ko‘p bo‘lsa, o‘sha so‘zga shuncha ko‘p vaqt ketgan." +
      (speech.repeats.some((r) => r.word < result.wordsRead)
        ? " So‘z oldidagi halqacha: o‘sha so‘zni qaytadan o‘qidi."
        : "")
    : null;
  return { facts, task: tonight(result.focus, name), words, timed, key };
}
