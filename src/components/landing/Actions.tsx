import { sampleReaderId } from "@/lib/demo-data";

import { Button } from "@/components/ui/button";

import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** The two ways in. Without accounts, the sample class is the only one. */
export function Actions({ className }: { className?: string }) {
  const t = useT();
  const sample = t("Namuna sinfni ko‘rish", "See the sample class");
  return (
    <div className={cn("flex flex-wrap items-center gap-x-6 gap-y-3", className)}>
      <Button asChild size="large" className="px-6 max-xs:w-full">
        <a href={`/demo/listen/${sampleReaderId}`}>
          {t("O‘qishni sinab ko‘rish", "Try a reading")}
        </a>
      </Button>
      <Button asChild variant="text">
        <a href="/demo">{sample}</a>
      </Button>
    </div>
  );
}
