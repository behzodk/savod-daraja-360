import { createFileRoute } from "@tanstack/react-router";

import { pageTitle } from "@/components/auth/title";
import { PublicHeader } from "@/components/landing/PublicHeader";
import { EMAIL } from "@/components/landing/Sections";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/privacy")({
  head: ({ match }) => pageTitle(match.context.lang, "Maxfiylik", "Privacy"),
  component: PrivacyPage,
});

function PrivacyPage() {
  const t = useT();
  const questions = [
    {
      q: t("Bola haqida nima saqlanadi?", "What is kept about a child?"),
      a: [
        t(
          "Siz yozgan ism, jurnaldagi raqam, o‘qish natijalari va o‘zingizning izohlaringiz. Tug‘ilgan sana, manzil, rasm yoki hujjat raqami so‘ralmaydi. Familiya shart emas.",
          "The name you enter, the register number, reading results and your own notes. We do not ask for a date of birth, address, photo or document number. A surname is not required.",
        ),
        t(
          "Yozuv tahlil qilingan bo‘lsa, so‘zlarning vaqti, to‘xtashlar va qaytarilgan so‘zlar ham saqlanadi.",
          "If a recording was analysed, the timing of words, stops and repeated words are also kept.",
        ),
        t(
          "Qaytarilgan so‘z yozuvda qanday eshitilgan bo‘lsa, shunday saqlanadi. Siz tasdiqlagan xatoda bola nima degani ham saqlanadi.",
          "A repeated word is kept as it was heard. For an error you confirm, what the child said is kept too.",
        ),
      ],
    },
    {
      q: t("Ovoz yozuvi qayerda turadi?", "Where is the recording kept?"),
      a: [
        t(
          "Yozuv faqat ochiq turgan sahifada turadi va sahifa yopilganda yo‘qoladi. Biz uni saqlamaymiz.",
          "The recording exists only in the open page and is gone when the page closes. We do not store it.",
        ),
        t(
          "Saqlanadigani so‘zlarning vaqti. Ovozning o‘zi saqlanmaydi.",
          "What is kept is the timing of words. The voice itself is not.",
        ),
      ],
    },
    {
      q: t("Ovoz boshqa xizmatga yuboriladimi?", "Is the audio sent to another service?"),
      a: [
        t(
          "Avtomatik tekshiruv qurilmangizda bajariladi. Yozuv faqat ruxsat berib, “ElevenLabs orqali tekshirish” tugmasini bossangiz yuboriladi. Shunda yozuv matnga aylantirish uchun ElevenLabs xizmatiga yuboriladi. Bolaning ismi yuborilmaydi. Yozuvda ism aytilgan bo‘lsa, u ham eshitiladi.",
          "Automatic checks run on your device. A recording leaves the device only if you consent and select “Check with ElevenLabs”. The recording is then sent to ElevenLabs to be turned into text. The child’s name is not sent. If a name is spoken in the recording, it will be heard.",
        ),
        t(
          "Bunda yozuv O‘zbekistondan tashqariga chiqadi va ElevenLabs uni o‘zida saqlab qolishi mumkin.",
          "This means the recording leaves Uzbekistan, and ElevenLabs may keep it.",
        ),
      ],
    },
    {
      q: t("Natijalarni kim ko‘radi?", "Who sees the results?"),
      a: [
        t(
          "Hisob egasi, ya’ni siz. Boshqa o‘qituvchilar ko‘ra olmaydi. Nosozlikni tuzatish uchun Savod360 texnik xodimi bazaga kirishi mumkin.",
          "The account owner: you. Other teachers cannot see them. Savod360 technical staff can reach the database to fix a fault.",
        ),
      ],
    },
    {
      q: t("Hammasini qanday o‘chiraman?", "How do I delete everything?"),
      a: [
        t(
          "Sozlamalarda “Hisobni o‘chirish” tugmasi bor. U sinflar, o‘quvchilar va natijalarni butunlay o‘chiradi.",
          "Settings has a “Delete account” button. It permanently removes classes, pupils and results.",
        ),
        t(
          "Zaxira nusxalar ma’lumotlar bazasi xizmati (Supabase) ularni o‘z jadvali bo‘yicha o‘chirguncha saqlanib turadi.",
          "Backup copies remain until our database provider, Supabase, removes them on its own schedule.",
        ),
      ],
    },
  ];

  return (
    <>
      <PublicHeader className="border-b border-rule" />
      <main className="px-4 pt-8 pb-16 sm:px-6 lg:px-8 lg:pt-16 lg:pb-24">
        <div className="mx-auto max-w-sheet">
          <h1 className="type-title">
            {t("Bolalar ma’lumoti bilan nima qilamiz", "What we do with children’s data")}
          </h1>
          {questions.map(({ q, a }) => (
            <section key={q} className="mt-8">
              <h2 className="type-heading">{q}</h2>
              {a.map((paragraph) => (
                <p key={paragraph} className="mt-2 max-w-[62ch]">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <p className="mt-12 border-t border-rule pt-4">
            {t("Savol bo‘lsa:", "Questions:")}{" "}
            <a
              href={`mailto:${EMAIL}`}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              {EMAIL}
            </a>
          </p>
        </div>
      </main>
    </>
  );
}
