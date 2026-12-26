import type { Activity, Passage } from "./types";

/** Built-in reading texts: three per grade, of comparable length and difficulty within a grade. */
export const builtinPassages: Passage[] = [
  // Grade 1
  {
    id: "lola-mushuk",
    title: "Lolaning mushugi",
    grade: 1,
    body: "Lolaning mushugi bor. U oppoq. Bugun mushuk yo‘q. Lola uni hovlida izladi. Keyin uyda izladi. Lola uni topa olmadi. U kosaga sut quydi. Mushuk darrov keldi. U eshik ortida uxlagan ekan.",
    events: [
      "Lolaning mushugi yo‘qoldi",
      "Lola uni hovlida va uyda izladi",
      "Lola kosaga sut quydi",
      "Mushuk keldi",
      "Mushuk eshik ortida uxlagan ekan",
    ],
    questions: [
      { ask: "Lola kosaga nima quydi?", answer: "Sut.", kind: "literal" },
      { ask: "Mushuk qayerda uxlagan ekan?", answer: "Eshik ortida.", kind: "literal" },
      {
        ask: "Mushuk nima uchun darrov keldi?",
        answer: "Sutni sezdi, uni ichgisi keldi.",
        kind: "inference",
      },
    ],
  },
  {
    id: "nodir-olma",
    title: "Qizil olma",
    grade: 1,
    body: "Nodir bog‘ga bordi. U katta qizil olma ko‘rdi. Olma juda baland edi. Nodirning bo‘yi yetmadi. U bobosini chaqirdi. Bobosi narvon olib keldi. Nodir olmani uzdi. Ular olmani birga yeyishdi.",
    events: [
      "Nodir bog‘da olma ko‘rdi",
      "Nodirning bo‘yi yetmadi",
      "Nodir bobosini chaqirdi",
      "Bobosi narvon olib keldi",
      "Nodir olmani uzdi",
      "Ular olmani birga yeyishdi",
    ],
    questions: [
      { ask: "Nodir bog‘da nima ko‘rdi?", answer: "Katta qizil olma.", kind: "literal" },
      { ask: "Bobosi nima olib keldi?", answer: "Narvon.", kind: "literal" },
      {
        ask: "Nodir nima uchun bobosini chaqirdi?",
        answer: "Olma baland edi, o‘zi uni uza olmadi. Unga yordam kerak edi.",
        kind: "inference",
      },
    ],
  },
  {
    id: "zilola-qorbobo",
    title: "Qorbobo",
    grade: 1,
    body: "Bugun qor yog‘di. Zilola hovliga chiqdi. U akasi bilan qorbobo yasadi. Uning burni sabzidan edi. Keyin hovliga echki keldi. U sabzini yeb qo‘ydi. Zilola rosa kuldi. Akasi yana sabzi olib keldi.",
    events: [
      "Qor yog‘di",
      "Zilola akasi bilan qorbobo yasadi",
      "Hovliga echki keldi",
      "Echki sabzini yeb qo‘ydi",
      "Akasi yana sabzi olib keldi",
    ],
    questions: [
      { ask: "Qorboboning burni nimadan edi?", answer: "Sabzidan.", kind: "literal" },
      { ask: "Hovliga qaysi hayvon keldi?", answer: "Echki.", kind: "literal" },
      {
        ask: "Zilola nima uchun kuldi?",
        answer: "Echki qorboboning burnini yeb qo‘ygani uchun.",
        kind: "inference",
      },
    ],
  },

  // Grade 2
  {
    id: "akmal",
    title: "Akmalning daftari",
    grade: 2,
    body: "Akmal maktabga ketayotgan edi. Yo‘lda u daftari uyda qolganini esladi. Akmal darrov orqasiga qaytdi. U daftarini olib chiqdi va bekatga yugurdi. Lekin avtobus ketib qolgan edi. Akmal maktabga piyoda bordi va darsga kech qoldi. Kechqurun u kitob va daftarlarini sumkasiga joyladi. Ertasi kuni esa uydan chiqishdan oldin sumkasini yana bir marta tekshirdi.",
    events: [
      "Akmal daftari uyda qolganini esladi",
      "Akmal uyga qaytib, daftarini oldi",
      "Avtobus ketib qoldi",
      "Akmal piyoda bordi va darsga kech qoldi",
      "Kechqurun u sumkasini tayyorladi",
      "Ertasi kuni u sumkasini yana tekshirdi",
    ],
    questions: [
      {
        ask: "Akmal nima uchun yo‘ldan orqasiga qaytdi?",
        answer: "Daftari uyda qolgan edi.",
        kind: "literal",
      },
      { ask: "Akmal maktabga qanday bordi?", answer: "Piyoda.", kind: "literal" },
      {
        ask: "Ertasi kuni Akmal nima uchun sumkasini yana tekshirdi?",
        answer: "Yana biror narsasi uyda qolib, kechikishni istamadi.",
        kind: "inference",
      },
    ],
  },
  {
    id: "madina-joja",
    title: "O‘ninchi jo‘ja",
    grade: 2,
    body: "Madina yozda buvisining uyiga bordi. U har kuni jo‘jalarga don berdi. Jo‘jalar o‘nta edi. Bir kuni kechqurun Madina ularni sanadi. Bittasi yo‘q edi. U hovlini aylanib chiqdi. Birdan chelak ichidan ovoz eshitildi. Jo‘ja chelakka tushib ketgan va chiqa olmayotgan ekan. Madina uni sekin olib, ona tovuqning yoniga qo‘ydi. Keyin chelakni to‘nkarib qo‘ydi.",
    events: [
      "Madina buvisinikida jo‘jalarga don berdi",
      "Madina jo‘jalarni sanadi, bittasi yo‘q edi",
      "Chelak ichidan ovoz eshitildi",
      "Madina jo‘jani chelakdan oldi",
      "Uni ona tovuqning yoniga qo‘ydi",
      "Madina chelakni to‘nkarib qo‘ydi",
    ],
    questions: [
      { ask: "Madina jo‘jalarga nima berdi?", answer: "Don.", kind: "literal" },
      {
        ask: "Madina bitta jo‘ja yo‘qligini qanday bildi?",
        answer: "Jo‘jalarni sanab ko‘rdi.",
        kind: "literal",
      },
      {
        ask: "Madina oxirida nima uchun chelakni to‘nkarib qo‘ydi?",
        answer: "Jo‘jalar yana ichiga tushib ketmasligi uchun.",
        kind: "inference",
      },
    ],
  },
  {
    id: "temur-lift",
    title: "Lift ishlamagan kun",
    grade: 2,
    body: "Temur ko‘p qavatli uyda yashaydi. Bugun lift ishlamay qoldi. Temur zinadan yuqoriga chiqa boshladi. Uchinchi qavatda u qo‘shnisi Salima buvini ko‘rdi. Buvining qo‘lida ikkita og‘ir xalta bor edi. U charchab, zinaga o‘tirib qolgan edi. Temur xaltalarni oltinchi qavatga olib chiqdi. Keyin uyidan buviga suv olib tushdi. Buvi suvni ichib, sekin yuqoriga chiqdi.",
    events: [
      "Lift ishlamay qoldi",
      "Temur zinadan chiqa boshladi",
      "U charchagan Salima buvini ko‘rdi",
      "Temur xaltalarni yuqoriga olib chiqdi",
      "Temur buviga suv olib tushdi",
      "Buvi sekin yuqoriga chiqdi",
    ],
    questions: [
      {
        ask: "Salima buvining qo‘lida nima bor edi?",
        answer: "Ikkita og‘ir xalta.",
        kind: "literal",
      },
      {
        ask: "Temur buviga uyidan nima olib tushdi?",
        answer: "Suv.",
        kind: "literal",
      },
      {
        ask: "Salima buvi nechanchi qavatda yashasa kerak va nega shunday deb o‘ylaysiz?",
        answer: "Oltinchi qavatda, chunki Temur uning xaltalarini o‘sha yerga olib chiqdi.",
        kind: "inference",
      },
    ],
  },

  // Grade 3
  {
    id: "nihol",
    title: "Niholning soyasi",
    grade: 3,
    body: "Dilshodlarning hovlisida, deraza yonida kichkina nihol o‘sardi. Uni bahorda Dilshod bobosi bilan birga ekkan edi. Yozda kunlar juda isib ketdi. Niholning barglari so‘lib, pastga osilib qoldi. Dilshod har kuni ertalab va kechqurun unga suv quydi. Bir haftadan keyin barglar yana yashnab ketdi. Shunda Dilshod niholning yoniga o‘tirib, uning soyasini daftariga chizdi. Soya juda kichkina, daftardan ham kichik edi. Oradan ko‘p yillar o‘tdi. Nihol katta daraxtga aylandi. Endi yozning issiq kunlarida butun oila uning soyasida choy ichadi. Dilshod esa eski daftaridagi rasmni ukasiga ko‘rsatib kuladi.",
    events: [
      "Dilshod bobosi bilan nihol ekdi",
      "Issiqda niholning barglari so‘lidi",
      "Dilshod har kuni suv quydi, barglar yashnadi",
      "Dilshod niholning soyasini chizdi",
      "Nihol katta daraxtga aylandi",
      "Endi oila uning soyasida choy ichadi",
    ],
    questions: [
      {
        ask: "Dilshod niholni kim bilan birga ekkan edi?",
        answer: "Bobosi bilan.",
        kind: "literal",
      },
      {
        ask: "Dilshod daftariga nimani chizdi?",
        answer: "Niholning soyasini.",
        kind: "literal",
      },
      {
        ask: "Yozda niholning barglari nima uchun so‘lib qoldi?",
        answer: "Kunlar issiq edi, niholga suv yetmadi.",
        kind: "inference",
      },
      {
        ask: "Dilshod eski rasmni ko‘rsatib, nima uchun kuladi?",
        answer: "Rasmda soya juda kichkina, hozir esa butun oila sig‘adigan darajada katta.",
        kind: "inference",
      },
    ],
  },
  {
    id: "jamshid-qayiq",
    title: "Ariqdagi qayiq",
    grade: 3,
    body: "Jamshid qog‘ozdan qayiq yasadi va uni uy oldidagi ariqqa qo‘ydi. Qayiq suvda tez suzib ketdi. Jamshid uning orqasidan yugurdi. Ko‘prik yonida qayiq birdan to‘xtadi. Jamshid egilib qarasa, shox-shabbalar suvning yo‘lini to‘sib qo‘ygan ekan. Shu sababli ko‘cha oxiridagi bog‘ga suv bormay qolgan edi. U amakisini chaqirdi. Amakisi uzun xaskash olib keldi va ikkovi shoxlarni tortib chiqardi. Suv yana shovqin bilan oqa boshladi. Qog‘oz qayiq esa ivib, yirtilib ketgan edi. Jamshid xafa bo‘lmadi. U uyga borib, bu safar taxtadan qayiq yasashga kirishdi.",
    events: [
      "Jamshid qayiq yasab, ariqqa qo‘ydi",
      "Qayiq ko‘prik yonida to‘xtadi",
      "Shox-shabbalar suvni to‘sib qo‘ygan ekan",
      "Jamshid va amakisi shoxlarni olib tashladi",
      "Suv yana oqa boshladi",
      "Jamshid taxtadan qayiq yasashga kirishdi",
    ],
    questions: [
      {
        ask: "Qayiq nima uchun ko‘prik yonida to‘xtab qoldi?",
        answer: "Shox-shabbalar suvning yo‘lini to‘sib qo‘ygan edi.",
        kind: "literal",
      },
      {
        ask: "Amakisi nima olib keldi?",
        answer: "Uzun xaskash.",
        kind: "literal",
      },
      {
        ask: "Jamshid va amakisining ishidan keyin ko‘cha oxiridagi bog‘da nima o‘zgardi?",
        answer: "Bog‘ga yana suv bora boshladi.",
        kind: "inference",
      },
      {
        ask: "Jamshid nima uchun ikkinchi qayiqni boshqa narsadan yasamoqchi bo‘ldi?",
        answer: "Qog‘oz suvda ivib yirtiladi, taxta esa chidamli.",
        kind: "inference",
      },
    ],
  },
  {
    id: "nargiza-surat",
    title: "Kitobdagi surat",
    grade: 3,
    body: "Nargiza kutubxonadan sayohat haqida kitob oldi. Uyda uni ochsa, sahifalar orasidan eski bir surat tushdi. Suratda ko‘l bo‘yida turgan ikki qiz bor edi. Nargiza ertasi kuni suratni kutubxonachiga olib bordi. Kutubxonachi daftarini varaqlab, kitobni oxirgi marta bir ayol olganini aniqladi va unga qo‘ng‘iroq qildi. Bir soatdan keyin ayol shoshib keldi. U bu suratni ikki yildan beri izlayotgan ekan. Suratdagi qizlardan biri uning o‘zi, ikkinchisi esa boshqa shaharga ko‘chib ketgan dugonasi edi. Ayol Nargizaga rahmat aytdi va ko‘l haqida uzoq gapirib berdi.",
    events: [
      "Nargiza kutubxonadan kitob oldi",
      "Kitobdan eski surat tushdi",
      "Nargiza suratni kutubxonachiga olib bordi",
      "Kutubxonachi ayolga qo‘ng‘iroq qildi",
      "Ayol kelib, suratini oldi",
      "Ayol ko‘l haqida gapirib berdi",
    ],
    questions: [
      {
        ask: "Suratda kimlar bor edi?",
        answer: "Ko‘l bo‘yida turgan ikki qiz.",
        kind: "literal",
      },
      {
        ask: "Kutubxonachi surat kimniki ekanini qanday aniqladi?",
        answer: "Daftaridan kitobni oxirgi marta kim olganini topdi.",
        kind: "literal",
      },
      {
        ask: "Bu surat ayol uchun nima uchun qadrli edi?",
        answer: "Unda uzoqqa ko‘chib ketgan dugonasi bilan birga tushgan edi.",
        kind: "inference",
      },
      {
        ask: "Matndagi “varaqlab” so‘zi nimani bildiradi?",
        answer: "Sahifalarni birin-ketin ochib.",
        kind: "vocabulary",
      },
    ],
  },

  // Grade 4
  {
    id: "kalit",
    title: "Yo‘qolgan kalit",
    grade: 4,
    body: "Sevara maktabdan qaytib, eshik oldida kalitini topa olmadi. U sumkasini to‘kib, paltosining cho‘ntaklarini birma-bir qarab chiqdi, ammo kalit hech qayerda yo‘q edi. Shunda Sevara yo‘lda nimalar qilganini eslashga urindi. U uyga kelayotib do‘konga kirgan, daftar uchun pul to‘layotganda kalitini peshtaxta ustiga qo‘ygan edi. Sevara do‘konga yugurdi, lekin eshikda qulf osilib turardi. Kun sovuq edi, onasi esa ishdan faqat kechqurun qaytardi. Qiz qo‘shni uyda yashaydigan xolasinikiga bordi va u yerdan onasiga qo‘ng‘iroq qildi. Kechgacha Sevara xolasinikida dars tayyorladi va issiq sho‘rva ichdi. Ertasi kuni ertalab sotuvchi kalitni unga qaytarib berdi. U kalitni g‘aladonga solib qo‘ygan ekan. Sevara o‘sha yerning o‘zida kichkina qo‘ng‘iroqchali ilgich sotib oldi va kalitini unga taqdi. Endi kalit qayerga tushsa ham, ovozi eshitiladi.",
    events: [
      "Sevara eshik oldida kalitini topa olmadi",
      "U kalitni do‘konda qoldirganini esladi",
      "Do‘kon yopiq edi",
      "Sevara onasi qaytguncha xolasinikida bo‘ldi",
      "Ertasi kuni sotuvchi kalitni qaytarib berdi",
      "Sevara qo‘ng‘iroqchali ilgich sotib oldi",
    ],
    questions: [
      {
        ask: "Sevara kalitini qayerda qoldirgan edi?",
        answer: "Do‘konda, peshtaxta ustida.",
        kind: "literal",
      },
      {
        ask: "Sevara nima uchun xolasinikiga bordi?",
        answer: "Uyga kira olmasdi, kun sovuq edi, onasi esa kechqurun qaytardi.",
        kind: "inference",
      },
      {
        ask: "Matndagi “g‘aladon” so‘zi nimani bildiradi?",
        answer: "Stol yoki peshtaxtaning tortib ochiladigan qutisi.",
        kind: "vocabulary",
      },
      {
        ask: "Sevara nima uchun aynan qo‘ng‘iroqchali ilgich tanladi?",
        answer: "Kalit tushib ketsa, ovozidan bilish uchun.",
        kind: "inference",
      },
    ],
  },
  {
    id: "zuhra-pilla",
    title: "Shitirlagan xona",
    grade: 4,
    body: "Bahorda Zuhraning oilasi ipak qurti boqishni boshladi. Avval qurtlar igna uchidek mayda edi. Zuhra va akasi har kuni tut bargi terib kelishardi. Qurtlar kechayu kunduz barg yeb, tez kattalashdi. Xonada yomg‘ir yog‘ayotgandek shitirlash eshitilardi. Bir kuni kechasi havo birdan sovib ketdi va qurtlar barg yemay qo‘ydi. Zuhraning otasi darrov pechkani yoqdi, chunki ipak qurti sovuqqa chidamaydi. Ertalabga borib xona isidi va shitirlash yana boshlandi. Bir oycha o‘tgach, qurtlar quruq shoxlarga chiqib, o‘z atrofiga ingichka tola o‘ray boshladi. Bir necha kundan keyin shoxlar oppoq pillalarga to‘ldi. Zuhra bitta pillani qulog‘iga tutib silkitdi. Ichida nimadir taqilladi. Otasi bitta pilladagi tolaning uzunligi bir kilometrga yetishini aytdi. Zuhra esa shuncha ip shunday kichik narsaga qanday sig‘ganiga hayron qoldi.",
    events: [
      "Zuhraning oilasi ipak qurti boqa boshladi",
      "Zuhra va akasi har kuni tut bargi terdi",
      "Havo sovib, qurtlar barg yemay qo‘ydi",
      "Otasi pechka yoqib, xonani isitdi",
      "Qurtlar shoxlarga chiqib, pilla o‘radi",
      "Zuhra tolaning uzunligini bilib, hayron qoldi",
    ],
    questions: [
      {
        ask: "Zuhra va akasi har kuni nima terib kelishardi?",
        answer: "Tut bargi.",
        kind: "literal",
      },
      {
        ask: "O‘sha kechasi xonadagi shitirlash nima uchun to‘xtab qoldi?",
        answer:
          "Havo soviganidan qurtlar barg yemay qo‘ydi, shitirlash esa barg yeyishdan chiqardi.",
        kind: "inference",
      },
      {
        ask: "Zuhrani oxirida nima hayron qoldirdi?",
        answer: "Bir kilometrga yetadigan ipning kichkina pillaga sig‘gani.",
        kind: "literal",
      },
      {
        ask: "Zuhra pillani silkitganda ichida nima taqillagan bo‘lishi mumkin?",
        answer: "O‘zini tola bilan o‘rab olgan qurt, ya’ni g‘umbak.",
        kind: "inference",
      },
    ],
  },
  {
    id: "farrux-velosiped",
    title: "Farruxning velosipedi",
    grade: 4,
    body: "Farruxning eski velosipedi bor edi. Uning zanjiri tez-tez chiqib ketardi. Shanba kuni mahallada velosiped poygasi bo‘lishi kerak edi. Farrux bir kun oldin zanjirni o‘zi tuzatmoqchi bo‘ldi. U hamma qismlarni yechib, yerga yoyib qo‘ydi, ammo qaysi biri qayerga o‘rnatilishini eslay olmadi. Kechga yaqin u qismlarni chelakka solib, burchakdagi ustaxonaga olib bordi. Usta Karim shoshilmadi. U Farruxga har bir qismni yechishdan oldin rasmini chizib qo‘yishni maslahat berdi. Ular velosipedni birga yig‘ishdi va zanjirning bitta bo‘g‘inini almashtirishdi. Ertasi kuni Farrux poygada to‘rtinchi bo‘lib keldi. Zanjir esa biror marta ham chiqmadi. Poygadan keyin qo‘shni bola o‘zining buzilgan samokatini olib keldi. Farrux asboblarini oldi, lekin vintlarni burashga shoshilmadi. U avval qog‘oz bilan qalam so‘radi.",
    events: [
      "Farrux poygadan oldin zanjirni tuzatmoqchi bo‘ldi",
      "U qismlarni yechdi, lekin qayta yig‘a olmadi",
      "Farrux qismlarni ustaxonaga olib bordi",
      "Usta bilan velosipedni yig‘ishdi",
      "Farrux poygada to‘rtinchi bo‘ldi",
      "Qo‘shni bola buzilgan samokatini olib keldi",
    ],
    questions: [
      {
        ask: "Farrux velosipedni nima uchun o‘zi yig‘a olmadi?",
        answer: "Qaysi qism qayerga o‘rnatilishini eslay olmadi.",
        kind: "literal",
      },
      {
        ask: "Farrux poygada nechanchi bo‘lib keldi?",
        answer: "To‘rtinchi.",
        kind: "literal",
      },
      {
        ask: "Zanjir poygada nima uchun biror marta ham chiqmadi?",
        answer: "Usta bilan zanjirning bitta bo‘g‘inini almashtirishgan edi.",
        kind: "inference",
      },
      {
        ask: "Farrux oxirida nima uchun qog‘oz bilan qalam so‘radi?",
        answer: "Samokatni yechishdan oldin qismlarining rasmini chizib olmoqchi bo‘ldi.",
        kind: "inference",
      },
    ],
  },
];

/** Short follow-up activities. They need only paper, a pencil and the text the child has read. */
export const activities: Activity[] = [
  {
    id: "syllable-arcs",
    focus: "decoding",
    title: { uz: "Bo‘g‘in yoylari", en: "Syllable arcs" },
    minutes: 7,
    steps: {
      uz: [
        "Bola xato o‘qigan so‘zlardan beshtasini qog‘ozga yirik qilib yozing.",
        "Bola har bir bo‘g‘in tagiga yoy chizsin.",
        "U barmog‘ini yoylar bo‘ylab yurgizib, so‘zni avval bo‘g‘inlab, keyin yaxlit o‘qisin.",
        "Bola shu so‘z bilan og‘zaki gap tuzsin.",
        "Oxirida beshta so‘zni aralash tartibda yana bir marta o‘qiting.",
      ],
      en: [
        "Write five of the words the child misread in large letters.",
        "Ask the child to draw an arc under each syllable.",
        "The child slides a finger along the arcs, reading the word by syllables and then as a whole.",
        "The child says a sentence using the word.",
        "Finish by having the child read all five words again in mixed order.",
      ],
    },
    usesMissedWords: true,
  },
  {
    id: "word-ladder",
    focus: "decoding",
    title: { uz: "So‘z zinasi", en: "Word ladder" },
    minutes: 8,
    steps: {
      uz: [
        "Bola qiynalgan uzun so‘zlardan uchtasini tanlang.",
        "Har bir so‘zning o‘zagini yozing, tagiga esa har safar bitta qo‘shimcha qo‘shib boring, masalan: kitob, kitobim, kitobimda.",
        "Bola zinani yuqoridan pastga o‘qib, har qatorda yangi qo‘shilgan qismni ko‘rsatsin.",
        "Keyin bola faqat eng pastdagi to‘liq so‘zni o‘qisin.",
        "So‘zni matndan topib, u bor gapni to‘liq o‘qiting.",
      ],
      en: [
        "Choose three long words the child struggled with.",
        "Write the root of each word and add one suffix per line below it, for example: kitob, kitobim, kitobimda.",
        "The child reads down the ladder, pointing to the part added on each line.",
        "The child then reads only the full word at the bottom.",
        "Find the word in the text and have the child read its whole sentence.",
      ],
    },
    usesMissedWords: true,
  },
  {
    id: "one-letter-change",
    focus: "decoding",
    title: { uz: "Bitta harf o‘zgardi", en: "Change one letter" },
    minutes: 5,
    steps: {
      uz: [
        "Qog‘ozga “bosh” so‘zini yozing va bolaga o‘qiting.",
        "Bitta harfini almashtirib, tagiga yangi so‘z yozing: tosh, qosh, qish.",
        "Bola har bir so‘zni o‘qib, qaysi harf o‘zgarganini aytsin.",
        "Endi so‘zlarni siz ayting, bola esa ularni yozsin.",
      ],
      en: [
        "Write the word “bosh” and have the child read it.",
        "Change one letter at a time and write each new word below: tosh, qosh, qish.",
        "The child reads each word and says which letter changed.",
        "Now you say the words and the child writes them.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "repeated-reading",
    focus: "fluency",
    title: { uz: "Uch marta o‘qish", en: "Read it three times" },
    minutes: 10,
    steps: {
      uz: [
        "Tanish matndan bola bir daqiqa atrofida o‘qiydigan parchani tanlang.",
        "Bola parchani ovoz chiqarib o‘qisin, siz esa ketgan vaqtni yozib qo‘ying.",
        "Qiynalgan so‘zlarini birga o‘qib, mashq qiling.",
        "Bola parchani yana ikki marta o‘qisin, har safar vaqtni yozing.",
        "Uchta natijani bolaga ko‘rsating va qaysi o‘qishi ravonroq chiqqanini so‘rang.",
      ],
      en: [
        "Choose a part of a familiar text that takes the child about a minute to read.",
        "The child reads it aloud while you write down the time.",
        "Practise the difficult words together.",
        "The child reads the part two more times, and you note the time each time.",
        "Show the child the three results and ask which reading sounded smoothest.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "echo-reading",
    focus: "fluency",
    title: { uz: "Aks sado", en: "Echo reading" },
    minutes: 6,
    steps: {
      uz: [
        "Matnni bolaning oldiga qo‘ying va birinchi gapni ifodali o‘qib bering.",
        "Bola o‘sha gapni matnga qarab, xuddi sizdek ohangda takrorlasin.",
        "Shu tarzda besh-olti gapni navbatma-navbat o‘qing.",
        "Oxirida bola shu gaplarning hammasini mustaqil o‘qisin.",
      ],
      en: [
        "Put the text in front of the child and read the first sentence aloud with expression.",
        "The child looks at the text and repeats the sentence with the same intonation.",
        "Go through five or six sentences this way, taking turns.",
        "Finally, the child reads all of those sentences alone.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "phrase-marking",
    focus: "fluency",
    title: { uz: "Gapni bo‘laklab o‘qish", en: "Phrase marking" },
    minutes: 8,
    steps: {
      uz: [
        "Matndan to‘rtta gapni qog‘ozga ko‘chirib yozing.",
        "Gapni o‘qib bering, bola esa siz to‘xtagan joylarga qiya chiziq qo‘ysin.",
        "Bola chiziqqacha bo‘lgan so‘zlarni bir nafasda, to‘xtamasdan o‘qisin.",
        "Keyin o‘sha gaplarni chiziqsiz matndan o‘qiting.",
      ],
      en: [
        "Copy four sentences from the text onto paper.",
        "Read each sentence aloud while the child draws a slash wherever you pause.",
        "The child reads the words up to each slash in one breath, without stopping.",
        "Then have the child read the same sentences from the unmarked text.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "five-finger-retell",
    focus: "comprehension",
    title: { uz: "Besh barmoq hikoyasi", en: "Five-finger retell" },
    minutes: 7,
    steps: {
      uz: [
        "Bola qo‘lini qog‘ozga qo‘yib, atrofidan chizib chiqsin.",
        "Barmoqlarga “kim”, “qayerda”, “nima bo‘ldi”, “keyin nima qildi” va “qanday tugadi” deb yozing.",
        "Bola matnni o‘qib, har bir barmoqqa bir-ikki so‘zdan javob yozsin.",
        "So‘ng matnga qaramay, barmoqlarini birma-bir bukib, hikoyani aytib bersin.",
      ],
      en: [
        "The child traces a hand on paper.",
        "Label the fingers “who”, “where”, “what happened”, “what they did next” and “how it ended”.",
        "The child reads the text and writes a one- or two-word answer on each finger.",
        "Without looking at the text, the child folds down one finger at a time and retells the story.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "event-chain",
    focus: "comprehension",
    title: { uz: "Voqealar zanjiri", en: "Event chain" },
    minutes: 10,
    steps: {
      uz: [
        "Matndagi beshta asosiy voqeani alohida qog‘oz bo‘laklariga yozing.",
        "Qog‘ozlarni aralashtirib, bolaga bering.",
        "Bola ularni voqealar tartibida terib chiqsin va matndan tekshirsin.",
        "Bola hikoyani “keyin”, “shuning uchun” va “lekin” so‘zlari bilan bog‘lab aytib bersin.",
        "Bitta qog‘ozni olib qo‘yib, usiz hikoya qanday o‘zgarishini so‘rang.",
      ],
      en: [
        "Write five main events from the text on separate slips of paper.",
        "Mix up the slips and give them to the child.",
        "The child puts them in story order and checks against the text.",
        "The child retells the story, linking events with “keyin” (then), “shuning uchun” (so) and “lekin” (but).",
        "Take one slip away and ask how the story would change without it.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "why-questions",
    focus: "comprehension",
    title: { uz: "Nega shunday bo‘ldi?", en: "Why did it happen?" },
    minutes: 8,
    steps: {
      uz: [
        "Bola matnni o‘qisin va undagi eng muhim voqeani aytsin.",
        "“Nega shunday bo‘ldi?” deb so‘rang va javobni kutib turing.",
        "Bola javobini tasdiqlaydigan gapni matndan topib, tagiga chizsin.",
        "Shu javob haqida yana “nega?” deb so‘rang va buni ikki-uch marta takrorlang.",
        "Oxirida bola sizga matn yuzasidan bitta “nega” savolini bersin.",
      ],
      en: [
        "The child reads the text and names its most important event.",
        "Ask “Why did that happen?” and give the child time to think.",
        "The child finds and underlines a sentence that supports the answer.",
        "Ask “why?” about that answer, and repeat this two or three times.",
        "Finally, the child asks you one “why” question about the text.",
      ],
    },
    usesMissedWords: false,
  },
  {
    id: "question-writer",
    focus: "independent",
    title: { uz: "Savolni o‘zim tuzaman", en: "I write the questions" },
    minutes: 10,
    steps: {
      uz: [
        "Bolaga yangi, biroz qiyinroq matn bering va uni ichida o‘qishini ayting.",
        "Bola javobi matnda aniq yozilgan bitta savol tuzsin.",
        "Keyin javobini o‘ylab topish kerak bo‘lgan yana bitta savol tuzsin.",
        "Savollarga siz yoki sinfdoshi javob bersin, bola esa javobni matndan tekshirsin.",
        "Bola matnga ikki-uch gapdan iborat davom yozsin.",
      ],
      en: [
        "Give the child a new, slightly harder text to read silently.",
        "The child writes one question whose answer is stated in the text.",
        "The child then writes another question whose answer has to be worked out.",
        "You or a classmate answer, and the child checks the answers against the text.",
        "The child writes two or three sentences that continue the text.",
      ],
    },
    usesMissedWords: false,
  },
];
