import { Link } from "@tanstack/react-router";

import { BookOpenText } from "lucide-react";
import { useT } from "@/lib/i18n";
import type { Space } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ProductHeader({
  space,
  current,
}: {
  space: Space;
  current?: "class" | "texts" | "settings";
}) {
  const t = useT();
  // Typed as `string`: the target routes are added by another work package.
  const home: string = `/${space}`;
  const links: { id: typeof current; to: string; label: string }[] = [
    { id: "class", to: home, label: t("Sinf", "Class") },
    { id: "texts", to: `${home}/texts`, label: t("Matnlar", "Texts") },
    { id: "settings", to: `${home}/settings`, label: t("Sozlamalar", "Settings") },
  ];
  return (
    <header className="product-header border-b border-rule bg-paper print:hidden">
      <div className="mx-auto flex min-h-16 max-w-[80rem] items-center justify-between gap-2 px-2 sm:px-6 lg:px-8">
        <Link to={home} className="wordmark inline-flex sm:text-xl min-h-11 items-center">
          <BookOpenText
            className="mr-2 hidden size-9 rounded-action bg-[#6245cd] p-1.5 text-paper xs:block"
            aria-hidden
          />
          Savod<span className="text-[#6441ce]">360</span>
        </Link>
        <nav aria-label={t("Asosiy", "Main")} className="flex">
          {links.map((link) => (
            <Link
              key={link.id}
              to={link.to}
              activeOptions={{ exact: true }}
              aria-current={current === link.id ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-action px-1.5 text-small sm:px-4 sm:text-body hover:bg-leaf",
                current === link.id && "bg-leaf text-[#5433bc] font-semibold",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
