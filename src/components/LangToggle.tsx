import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAMES: Record<Lang, string> = { uz: "O‘zbekcha", en: "English" };

/** "O‘zbekcha / English": the current one is bold, the other a button. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <span className={cn("inline-flex items-center gap-2 print:hidden", className)}>
      {(["uz", "en"] as const).map((code, i) => (
        <span key={code} className="inline-flex items-center gap-2">
          {i > 0 && <span aria-hidden>/</span>}
          {code === lang ? (
            <span
              lang={code}
              aria-current="true"
              className="inline-flex min-h-11 items-center font-bold"
            >
              {NAMES[code]}
            </span>
          ) : (
            <Button
              variant="text"
              className="font-normal no-underline hover:underline"
              lang={code}
              onClick={() => setLang(code)}
            >
              {NAMES[code]}
            </Button>
          )}
        </span>
      ))}
    </span>
  );
}
