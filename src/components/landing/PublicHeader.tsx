import { Link } from "@tanstack/react-router";

import { LangToggle } from "@/components/LangToggle";
import { supabaseConfig } from "@/lib/env";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Wordmark, language, log in. Not sticky, no in-page navigation. */
export function PublicHeader({ className }: { className?: string }) {
  const t = useT();
  const link = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";
  return (
    <header className={cn("px-4 sm:px-6 lg:px-8", className)}>
      <div className="mx-auto flex min-h-14 max-w-register items-center justify-between gap-3">
        <Link to="/" className="wordmark inline-flex min-h-11 items-center">
          Savod360
        </Link>
        <div className="flex items-center gap-4 sm:gap-6">
          {/* On a phone only the other language is shown. */}
          <LangToggle className="max-sm:[&_[aria-current]]:hidden max-sm:[&_[aria-hidden]]:hidden" />
          <Link to="/login" className={link}>
            {t("Kirish", "Log in")}
          </Link>
          {supabaseConfig && (
            <Link to="/signup" className={cn(link, "max-sm:hidden")}>
              {t("Hisob ochish", "Create an account")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
