import { Link, createFileRoute } from "@tanstack/react-router";

import { LangToggle } from "@/components/LangToggle";
import { Actions } from "@/components/landing/Actions";
import { PublicHeader } from "@/components/landing/PublicHeader";
import { ASession, EMAIL, NotHeard, SamePace, WhyHere } from "@/components/landing/Sections";
import { Stage } from "@/components/landing/Stage";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  const t = useT();
  const footerLink = "inline-flex min-h-11 items-center underline underline-offset-4";
  const lead = (className: string) => (
    <div className={className}>
      <p className="max-w-[52ch] text-lead">
        {t(
          "Bola hikoyani ovoz chiqarib o‘qiydi va savollarga javob beradi. Savod360 u nimani tushunganini, qaysi so‘zlarda qiynalganini va qayerda to‘xtaganini ko‘rsatadi.",
          "Children read a story aloud and answer a short quiz. See what they understood, which words changed and where they paused.",
        )}
      </p>
      <Actions className="mt-4" />
    </div>
  );
  return (
    <>
      <div className="bg-cover">
        <PublicHeader className="[&>div]:max-w-desk" />
        {/* Wide: the words above the page, side by side. Phone: the page comes first. */}
        <div className="px-4 pt-3 pb-5 sm:px-6 lg:px-8 lg:pt-8 lg:pb-8">
          <div className="mx-auto grid max-w-desk items-end gap-x-12 lg:grid-cols-12">
            <h1 className="type-display max-w-[16ch] lg:col-span-7">
              {t("Bola o‘qiganini tushundimi?", "Did the child understand the story?")}
            </h1>
            {lead("hidden lg:col-span-5 lg:block")}
          </div>
        </div>
      </div>

      <main>
        {lead("mx-auto my-5 max-w-desk px-4 sm:px-6 lg:hidden")}
        <Stage />
        <div className="px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto flex max-w-desk flex-col gap-24 lg:gap-36">
            <SamePace />
            <NotHeard />
            <ASession />
            <WhyHere />
          </div>
        </div>
      </main>

      <section className="bg-cover px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-desk">
          <h2 className="type-display max-w-[20ch]">
            {t("Ertaga bitta bolani tinglab ko‘ring", "Listen to one child tomorrow")}
          </h2>
          <p className="mt-6 max-w-[48ch] text-lead">
            {t(
              "Sinf ro‘yxatini kiritsangiz, birinchi tinglashga tayyorsiz.",
              "Enter your class list and you are ready for the first session.",
            )}
          </p>
          <Actions className="mt-8" />
        </div>
      </section>

      <footer className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-desk flex-wrap items-center gap-x-8">
          <p>{t("Savod360, Jizzax", "Savod360, Jizzakh")}</p>
          <Link to="/privacy" className={footerLink}>
            {t("Maxfiylik", "Privacy")}
          </Link>
          <a href={`mailto:${EMAIL}`} className={footerLink}>
            {EMAIL}
          </a>
          <LangToggle className="sm:ml-auto" />
        </div>
      </footer>
    </>
  );
}
