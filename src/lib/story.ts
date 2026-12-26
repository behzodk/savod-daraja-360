import type { Passage } from "./types";

// Each picture names a word in the story. A blank asks for one spelling choice.
const stories: Record<string, [string, string, string, string, string]> = {
  "lola-mushuk": ["🐈", "m_shuk", "u", "o", "“Sut” so‘zidagi unli tovushni eshitib ko‘r."],
  "nodir-olma": ["🍎", "_lma", "o", "a", "“Ona” so‘zi qaysi tovush bilan boshlanadi?"],
  "zilola-qorbobo": ["☃️", "_orbobo", "q", "k", "“Qish” so‘zining boshidagi tovushni esla."],
  akmal: ["🚌", "avt_bus", "o", "a", "“Olma” so‘zining boshidagi tovushni ayt."],
  "madina-joja": ["🐥", "j_ja", "o‘", "o", "“Ko‘l” so‘zidagi unlini esla."],
  "temur-lift": ["🏢", "li_t", "f", "p", "“Daftar” so‘zida “t” dan oldin qaysi harf bor?"],
  nihol: ["🌱", "ni_ol", "h", "x", "“Bahor” so‘zining o‘rtasidagi harfni esla."],
  "jamshid-qayiq": ["⛵", "qayi_", "q", "k", "“Baliq” so‘zi ham shu harf bilan tugaydi."],
  "nargiza-surat": [
    "📖",
    "kito_",
    "b",
    "p",
    "“Kitobim” deb aytib ko‘r. “O” dan keyin nimani eshitding?",
  ],
  kalit: ["🔑", "kal_t", "i", "e", "“Ip” so‘zidagi unlini eshitib ko‘r."],
  "zuhra-pilla": ["🐛", "pi_a", "ll", "l", "“Tilla” so‘zida nechta “l” bor?"],
  "farrux-velosiped": ["🚲", "v_losiped", "e", "i", "“Velo” deb sekin ayt. Birinchi unlini top."],
};

export function storyFor(passage: Passage) {
  const item = stories[passage.id];
  if (!item) return null;
  const [picture, blank, right, other, hint] = item;
  return { picture, blank, right, other, hint, expected: blank.replace("_", right) };
}
