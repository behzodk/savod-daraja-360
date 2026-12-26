import type { Passage } from "./types";

// Alternatives follow each passage's question order. The answer key stays in content.ts.
const alternatives: Record<string, string[][]> = {
  "lola-mushuk": [["Suv."], ["Daraxt tagida."], ["Lola uni chaqirdi."]],
  "nodir-olma": [["Katta sariq nok."], ["Savat."], ["Olmani yuvish uchun suv kerak edi."]],
  "zilola-qorbobo": [["Bodringdan."], ["Quyon."], ["Akasi qorga yiqilgani uchun."]],
  akmal: [
    ["Avtobus bekatini o‘tkazib yubordi.", "Kitobini maktabda unutgan edi."],
    ["Avtobusda.", "Velosipedda."],
    ["Yangi daftar sotib olmoqchi edi.", "Avtobus chiptasini izlayotgan edi."],
  ],
  "madina-joja": [
    ["Sut.", "Sabzi."],
    ["Buvisi unga aytdi.", "Ona tovuq jo‘jani izlay boshladi."],
    ["Donni yomg‘irdan asrash uchun.", "Jo‘jaga soya qilish uchun."],
  ],
  "temur-lift": [
    ["Ikkita bo‘sh chelak.", "Bir savat olma."],
    ["Choy.", "Non."],
    [
      "Uchinchi qavatda, chunki Temur uni shu yerda ko‘rdi.",
      "Birinchi qavatda, chunki u liftga chiqmadi.",
    ],
  ],
  nihol: [
    ["Ukasi bilan.", "Otasi bilan."],
    ["Niholning barglarini.", "Derazadan ko‘ringan hovlini."],
    ["Niholga quyosh nuri tushmadi.", "Kechalari havo sovib ketdi."],
    ["Rasmda ukasi daraxt tepasiga chiqib olgan.", "U niholning barglarini teskari chizgan."],
  ],
  "jamshid-qayiq": [
    ["Qayiqning ipi ko‘prikka ilindi.", "Shamol qayiqni qirg‘oqqa surdi."],
    ["Bir bo‘lak taxta.", "Uzun arqon."],
    ["Bog‘dagi ariq butunlay quridi.", "Bog‘da yangi ko‘prik paydo bo‘ldi."],
    [
      "Qog‘oz qayiq suvda juda tez suzib ketardi.",
      "Amakisi undan kattaroq qayiq yasashni so‘radi.",
    ],
  ],
  "nargiza-surat": [
    ["Ko‘l bo‘yida turgan ikki bola va ularning otasi.", "Kutubxonada kitob o‘qiyotgan ikki qiz."],
    ["Suratning orqasidan ayolning ismini o‘qidi.", "Nargiza suratdagi ayolni tanib qoldi."],
    [
      "Bu uning birinchi sayohatida olingan yagona surati edi.",
      "Suratni onasi tug‘ilgan kuniga sovg‘a qilgan edi.",
    ],
    ["Yangi varaq qo‘shib.", "Sahifani yirtib olib."],
  ],
  kalit: [
    ["Maktabda, parta ustida.", "Xolasinikida, stol ustida.", "Do‘kon oldida, yo‘lakda."],
    [
      "Xolasi unga zaxira kalitni olib kelishni buyurgan edi.",
      "Xolasi bilan do‘konga daftar olish uchun borishi kerak edi.",
      "Onasi uni xolasinikida kutayotganini bilardi.",
    ],
    [
      "Do‘kon eshigiga osiladigan qulf.",
      "Xaridlarni olib yurish uchun mato sumka.",
      "Mahsulotlar terib qo‘yiladigan ochiq tokcha.",
    ],
    [
      "Onasi kelganini eshik oldidan bilish uchun.",
      "Kalitni boshqa kalitlardan rangiga qarab ajratish uchun.",
      "Sotuvchiga do‘konga kirganini bildirish uchun.",
    ],
  ],
  "zuhra-pilla": [
    ["Tok bargi.", "Tut mevasi.", "Quruq shoxlar."],
    [
      "Yomg‘ir tingach, tomga tomchilar tushmay qo‘ydi.",
      "Qurtlar pilla o‘rash uchun shoxlarga chiqib ketdi.",
      "Pechka o‘chganidan so‘ng o‘tin chirsillamay qoldi.",
    ],
    [
      "Bir nechta qurtning bitta pillani birga o‘rashi.",
      "Pillalarning bir kechada yashil rangga kirishi.",
      "Tut barglarining sovuqda ham yangi turishi.",
    ],
    [
      "Qurt o‘zi bilan olib kirgan mayda shoxcha.",
      "Pilla ichida qolgan quruq tut bargi.",
      "Shoxdan tushgan mayda tut urug‘i.",
    ],
  ],
  "farrux-velosiped": [
    [
      "Zanjirning barcha bo‘g‘inlari sinib ketdi.",
      "Asboblarini qo‘shni bolaga berib yubordi.",
      "Qismlardan biri yerda yo‘qolib qoldi.",
    ],
    ["Birinchi.", "Ikkinchi.", "Uchinchi."],
    [
      "Farrux poygada yangi velosiped mindi.",
      "Usta zanjirni butunlay yangisiga almashtirdi.",
      "Farrux poyga davomida zanjirni qayta taqib bordi.",
    ],
    [
      "Poygadagi o‘rnini yozib qo‘ymoqchi edi.",
      "Ustaga kerakli asboblar ro‘yxatini yozmoqchi edi.",
      "Qo‘shni bolaga poyga yo‘lini chizib bermoqchi edi.",
    ],
  ],
};

const pictures: Record<string, string[][]> = {
  "lola-mushuk": [
    ["🥛", "💧"],
    ["🚪", "🌳"],
    ["🥛", "📣"],
  ],
  "nodir-olma": [
    ["🍎", "🍐"],
    ["🪜", "🧺"],
    ["🌳", "🚿"],
  ],
  "zilola-qorbobo": [
    ["🥕", "🥒"],
    ["🐐", "🐇"],
    ["🐐", "🤸"],
  ],
  akmal: [[], ["🚶", "🚌", "🚲"]],
  "madina-joja": [["🌾", "🥛", "🥕"]],
  "temur-lift": [
    ["🛍️", "🪣", "🧺"],
    ["💧", "🍵", "🍞"],
  ],
};

// One clue per question, in the same order as the choices.
const hints: Record<string, string[]> = {
  "lola-mushuk": [
    "Bu ichimlik oppoq.",
    "Kimdir kirsa, u ochiladi. Mushuk uning orqasida edi.",
    "Lola kosani to‘ldirishi bilan mushuk keldi. U nimani sezgan bo‘lishi mumkin?",
  ],
  "nodir-olma": [
    "Meva qip-qizil edi.",
    "Bu narsaning pog‘onalari bor.",
    "Nodir qo‘lini cho‘zsa, mevaga yetarmidi?",
  ],
  "zilola-qorbobo": [
    "Bu sabzavot uzun va to‘q sariq.",
    "Bu hayvonning soqoli bor. U ma’raydi.",
    "Hayvon kelgach, qorboboning yuzida nima yetishmay qoldi?",
  ],
  akmal: [
    "Akmal qaytib kelgach, uyidan nimani olib chiqdi?",
    "Akmal bekatga yetganida avtobus ketib bo‘lgan edi. Endi u qanday boradi?",
    "Kecha Akmal nega darsga kech qolganini esla.",
  ],
  "madina-joja": [
    "Jo‘jalar yerga sepilgan mayda yemni tumshug‘i bilan cho‘qiydi.",
    "Avval o‘nta jo‘ja bor edi. Hammasi shu yerdaligini sen qanday tekshirarding?",
    "Chelak tik turganida jo‘ja bilan nima sodir bo‘ldi?",
  ],
  "temur-lift": [
    "Buvi zinada charchab o‘tirgan edi. Temur unga nimani ko‘tarishda yordam berdi?",
    "Buvi uni ichib, keyin zinadan chiqishda davom etdi.",
    "Temur buvini qayerda uchratganini esla. Xaltalarni qayergacha olib chiqdi?",
  ],
  nihol: [
    "Bu odam Dilshodning otasi yoki onasining otasi.",
    "Quyosh chiqqanda nihol yonida yerga nima tushadi?",
    "Dilshod ertalab va kechqurun nima qilgach, barglar yana yashnadi?",
    "Daftardagi rasmni oilaning hozir choy ichadigan joyi bilan solishtir.",
  ],
  "jamshid-qayiq": [
    "Qayiq ham, bog‘ga oqayotgan suv ham to‘xtadi. Ularning yo‘lida nima bor edi?",
    "Shoxlarni yig‘ish uchun qaysi asbobning uzun dastasi va tishlari bor?",
    "Shoxlar olib tashlangach, ariqdan yana qanday ovoz eshitildi?",
    "Birinchi qayiq suvda uzoq turgach, qog‘ozga nima bo‘ldi?",
  ],
  "nargiza-surat": [
    "Ayol suratdagi dugonasini esladi. Ular qayerda turgan edi?",
    "Kutubxonachi telefon qilishdan oldin nimani varaqladi?",
    "Ayol suratdagi ikkinchi qizni hozir tez-tez ko‘ra oladimi?",
    "Daftarning qaysi betida ism yozilganini bilmasang, uni qanday qidirasan?",
  ],
  kalit: [
    "Sevara daftar uchun pul to‘lashga qo‘llarini bo‘shatgan paytni esla.",
    "Tashqarida havo qanday edi? Onasi qachon qaytardi?",
    "Sotuvchi kalitni topib, uni ichkariga solib qo‘ydi. Qaysi joyni yopib qo‘yish mumkin?",
    "Ilgich yerga tushganida Sevara uni ko‘rmasa ham qanday sezadi?",
  ],
  "zuhra-pilla": [
    "Qurtlar nimani yeyayotgan edi? Shu daraxtning mevasini ham esla.",
    "Pechka yoqilgach, xonada nima o‘zgardi? Qurtlar yana nima qila boshladi?",
    "Otasi aytgan uzunlikni Zuhraning qo‘lidagi pillaning kattaligi bilan solishtir.",
    "Tolani o‘z atrofiga o‘ragan jonivor qayerda qoldi?",
  ],
  "farrux-velosiped": [
    "Hamma qismlar yerda edi. Ustaning rasm chizish haqidagi maslahati nimaga yordam beradi?",
    "Farruxdan oldin uch bola marraga yetib kelgan.",
    "Usta bilan Farrux zanjirning qanchasini almashtirganini esla.",
    "Farrux bu safar vintlarni yechishga shoshilmadi. Ustaning qaysi maslahatini esladi?",
  ],
};

export function quizFor(passage: Passage) {
  const rows = alternatives[passage.id];
  if (!rows || rows.length !== passage.questions.length) return [];
  return passage.questions.map((question, i) => ({
    ...question,
    hint: hints[passage.id][i],
    options: [question.answer, ...rows[i]].map((text, j) => ({
      text,
      picture: pictures[passage.id]?.[i]?.[j],
      correct: j === 0,
    })),
  }));
}

export function shuffle<T>(items: T[]) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
