import { Link } from "@tanstack/react-router";

import { LangToggle } from "./LangToggle";
import { useT } from "@/lib/i18n";

/** Says on every demo page that the data is invented. */
export function DemoBanner() {
  const t = useT();
  // Typed as `string`: the sign-up route is added by another work package.
  const signup: string = "/signup";
  return (
    <div className="bg-leaf text-small print:hidden">
      <div className="mx-auto flex max-w-register flex-wrap items-center gap-x-4 px-4 py-1 sm:px-6 lg:px-8">
        <p className="py-1">
          {t(
            "Namuna sinf. Ismlar va natijalar o‘ylab topilgan, o‘zgarishlar saqlanmaydi.",
            "Sample class. Names and results are invented, and changes are not saved.",
          )}
        </p>
        <Link
          to={signup}
          className="inline-flex min-h-11 items-center underline underline-offset-4"
        >
          {t("O‘z sinfingizni oching", "Set up your own class")}
        </Link>
        <LangToggle className="ml-auto" />
      </div>
    </div>
  );
}
