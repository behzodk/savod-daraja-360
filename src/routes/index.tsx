import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClassGroups } from "@/components/savod/ClassGroups";
import { ConceptMap } from "@/components/savod/ConceptMap";
import { ReadingLegend, ReadingPassage } from "@/components/savod/ReadingPassage";
import { SavodLogo } from "@/components/savod/SavodLogo";
import { ScoreBadge } from "@/components/savod/ScoreBadge";
import { passages } from "@/lib/savod/data";
import { skills } from "@/lib/savod/labels";
import { buildAssessmentFromProfile } from "@/lib/savod/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  component: Landing,
});

const nav = [
  { href: "#results", label: "Natijalar" },
  { href: "#problem", label: "Muammo" },
  { href: "#how", label: "Qanday ishlaydi" },
  { href: "#teacher", label: "O‘qituvchi uchun" },
];

function Landing() {
  return (
    <>
      <header className="sticky top-0 z-30 bg-feruza">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <SavodLogo />
          <nav aria-label="Sahifa bo‘limlari" className="hidden gap-7 text-sm font-medium md:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="py-3 underline-offset-4 hover:underline">
                {n.label}
              </a>
            ))}
          </nav>
          <Button asChild>
            <Link to="/assessment/setup">Demoni ko‘rish</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="bg-linear-to-b from-feruza from-[calc(100%-9rem)] to-background to-[calc(100%-9rem)]">
          <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
            <h1 className="max-w-[19ch] text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-6xl">
              Bola matnni ravon o‘qishi mumkin. Ammo bu uni{" "}
              <span className="marker marker-draw">tushundi</span> degani emas.
            </h1>
            <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <p className="max-w-[52ch] text-lg">
                Savod360 o‘qishdagi muammoning qayerda boshlanishini ko‘rsatadi: so‘zlarni tanishda,
                ravonlikda yoki mazmunni tushunishda. Boshlang‘ich sinflar uchun 90 soniyalik
                diagnostika.
              </p>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link to="/assessment/setup">
                    <Mic aria-hidden /> Baholashni boshlash
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-transparent">
                  <Link to="/dashboard">O‘qituvchi panelini ko‘rish</Link>
                </Button>
              </div>
            </div>
            <Lenses />
          </div>
        </section>

        <Comparison />

        <section id="how" className="border-t">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <h2 className="text-3xl font-bold sm:text-4xl">Qanday ishlaydi</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
              <Step title="1. Ovoz chiqarib o‘qish" text="Bola matnni 60 soniya davomida o‘qiydi.">
                {`${passages[0].text.split(". ").slice(0, 2).join(". ")}.`}
              </Step>
              <Step
                title="2. O‘z so‘zlari bilan aytib berish"
                text="Matn ekrandan yo‘qoladi. Bola eslab qolganini qayta hikoya qiladi."
              />
              <Step
                title="3. Xulosa chiqarish"
                text="Savod360 matnda bevosita yozilmagan bitta mantiqiy savol beradi."
              >
                {passages[0].inferenceQuestion}
              </Step>
            </ol>
          </div>
        </section>

        <section id="teacher" className="bg-primary text-primary-foreground">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-16">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl">
                Sinfingizning o‘qish holatini bir qarashda ko‘ring.
              </h2>
              <p className="mt-4 text-lg">
                Muammoni 15 yoshda emas, boshlang‘ich sinfdayoq ko‘rish kerak. Savod360 o‘qituvchiga
                bolaning qiyinchiligi qaysi bosqichda boshlanganini erta aniqlashga yordam beradi.
              </p>
              <Button asChild size="lg" variant="outline" className="mt-8 text-foreground">
                <Link to="/dashboard">
                  Panelni ochish <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>
            <div className="text-foreground">
              <ClassGroups />
              <p className="mt-3 text-sm text-primary-foreground">
                Namuna sinf. Har bir katak bitta o‘quvchi.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-feruza">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <h2 className="max-w-[20ch] text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-6xl">
              Har bir bolaga bir xil mashq emas, <span className="marker">kerakli yordamni</span>{" "}
              bering.
            </h2>
            <Button asChild size="lg" className="mt-8">
              <Link to="/assessment/setup">
                Savod360 demosini boshlash <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-4 px-4 py-10 text-sm text-muted-foreground sm:px-6">
        <p>
          O‘zbekiston maktablari uchun ishlab chiqilgan MVP.
          <br />
          AI Hackathon Jizzakh 2026
        </p>
        <p>
          <a
            href="mailto:info@savod360.uz"
            className="font-medium text-foreground underline underline-offset-4"
          >
            info@savod360.uz
          </a>
          <br />
          Jizzax, O‘zbekiston
        </p>
      </footer>
    </>
  );
}

const sample = buildAssessmentFromProfile(
  { demoProfileId: "fluent_low_comp" },
  "azizbek",
  "Azizbek Rasulov",
  "akmal",
);

const questions = {
  decoding: "Qaysi so‘zlar to‘g‘ri o‘qildi, tashlab ketildi, takrorlandi yoki almashtirildi?",
  fluency: `O‘qish tezligi, pauzalar va ikkilanish tahlil qilinadi. Bu yerda ${sample.wordsPerMinute} so‘z/min va ${sample.pauses.length} ta sezilarli pauza.`,
  comprehension:
    "Bola matnni ko‘rmasdan qayta hikoya qiladi. Voqealarni eslab qoldimi, sababini tushundimi?",
};

/** The product in one object: a single reading seen through each of the three skills. */
function Lenses() {
  return (
    <Tabs
      id="results"
      defaultValue="decoding"
      className="mt-10 rounded-lg border bg-card p-4 shadow-[0_18px_40px_-24px_oklch(0.25_0.04_225/0.45)] sm:p-8"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h2 className="text-xl font-bold">Bitta o‘qish, uchta alohida ko‘nikma</h2>
        <TabsList className="grid h-auto grid-cols-3">
          {skills.map((s) => (
            <TabsTrigger
              key={s.key}
              value={s.key}
              className="h-11 flex-wrap gap-x-2 gap-y-0 px-2 max-sm:h-16 sm:px-4"
            >
              {s.label} <ScoreBadge value={sample.scores[s.key]} />
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {skills.map((s) => (
        <TabsContent key={s.key} value={s.key} className="mt-6 lg:min-h-96">
          <p className="mb-5 max-w-[70ch] text-muted-foreground">{questions[s.key]}</p>
          {s.key === "comprehension" ? (
            <div className="grid gap-8 lg:grid-cols-2">
              <ConceptMap passage={passages[0]} analysis={sample} />
              <blockquote className="self-start">
                <p className="font-reading text-xl leading-relaxed">
                  “{sample.retellingTranscript}”
                </p>
                <footer className="mt-3 text-sm text-muted-foreground">
                  Azizbekning qayta hikoyasi (namuna). Voqealarni aytdi, sababini aytmadi.
                </footer>
              </blockquote>
            </div>
          ) : (
            <>
              <ReadingPassage
                words={sample.words}
                pauses={s.key === "fluency" ? sample.pauses : []}
                showWords={s.key === "decoding"}
              />
              {s.key === "decoding" && (
                <div className="mt-6">
                  <ReadingLegend />
                </div>
              )}
            </>
          )}
        </TabsContent>
      ))}
    </Tabs>
  );
}

const pair = [
  {
    name: "Madina",
    speed: 86,
    understanding: 91,
    text: "Sekinroq, ayrim pauzalar bilan o‘qidi, ammo matn mazmunini yaxshi tushundi. Unga ravon o‘qish mashqlari tavsiya etiladi.",
  },
  {
    name: "Aziz",
    speed: 95,
    understanding: 47,
    text: "Ravon va ishonchli o‘qidi, voqealarni eslab qoldi, ammo sabab va natija bog‘lanishini tushuntira olmadi.",
  },
];

function Comparison() {
  return (
    <section id="problem" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="text-3xl font-bold sm:text-4xl">Bir xil tezlik. Ikki xil ehtiyoj.</h2>
      <p className="mt-3 max-w-[60ch] text-lg text-muted-foreground">
        Ikki o‘quvchining o‘qish tezligi yaqin. Ammo ulardan biri matn mazmunini tushunmaydi.
      </p>
      <div className="mt-12 space-y-14">
        <Scale label="Tezlik, so‘z/min" values={pair.map((p) => [p.name, p.speed])} />
        <Scale label="Tushunish, 100 dan" values={pair.map((p) => [p.name, p.understanding])} gap />
      </div>
      <div className="mt-12 grid gap-8 sm:grid-cols-2">
        {pair.map((p) => (
          <div key={p.name}>
            <h3 className="text-lg font-bold">{p.name}</h3>
            <p className="mt-1 max-w-[52ch] text-muted-foreground">{p.text}</p>
          </div>
        ))}
      </div>
      <p className="mt-12 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
        Tez o‘qish har doim ham <span className="marker">tushunib o‘qish</span> emas.
      </p>
    </section>
  );
}

/** Both children on one 0-100 axis: close together on speed, far apart on understanding. */
function Scale({
  label,
  values,
  gap,
}: {
  label: string;
  values: [name: string, value: number][];
  gap?: boolean;
}) {
  const sorted = [...values].sort((a, b) => a[1] - b[1]);
  const [low, high] = sorted.map((v) => v[1]);
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-[11rem_1fr] sm:items-center">
      <h3 className="font-semibold">{label}</h3>
      <div className="relative mr-6 h-3 rounded-full bg-muted">
        <div
          className={cn("absolute inset-y-0", gap ? "bg-watch-soft" : "bg-feruza")}
          style={{ left: `${low}%`, width: `${high - low}%` }}
        />
        {sorted.map(([name, value], i) => (
          <div key={name} className="absolute top-1/2" style={{ left: `${value}%` }}>
            <span className="absolute size-5 -translate-1/2 rounded-full border-4 border-card bg-primary" />
            <span
              className={cn(
                "absolute bottom-4 text-sm whitespace-nowrap",
                i === 0 ? "right-0 translate-x-3 text-right" : "-translate-x-3 pl-1",
              )}
            >
              {name} <strong className="tabular-nums">{value}</strong>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Step({ title, text, children }: { title: string; text: string; children?: string }) {
  return (
    <li>
      <div
        className={cn(
          "flex h-52 items-center rounded-lg border p-5 font-reading text-lg leading-relaxed",
          children ? "bg-card" : "justify-center border-dashed border-input",
        )}
      >
        {children ?? <Mic className="size-8 text-primary" aria-hidden />}
      </div>
      <h3 className="mt-5 text-lg font-bold">{title}</h3>
      <p className="mt-1 text-muted-foreground">{text}</p>
    </li>
  );
}
