import { useState } from "react";
import { Printer } from "lucide-react";

import { PrintSheet } from "./PrintSheet";
import { ActivitySteps } from "@/components/ActivitySteps";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLang, useT } from "@/lib/i18n";
import type { Activity } from "@/lib/types";

/** One activity for everyone in the filtered group. */
export function GroupActivity({
  activity,
  missed,
  group,
}: {
  activity: Activity;
  missed: string[];
  group: string;
}) {
  const t = useT();
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-rule pb-3">
      <p>
        <span className="font-[560]">{activity.title[lang]}</span>,{" "}
        {t(`${activity.minutes} daqiqa`, `${activity.minutes} minutes`)}
      </p>
      <Button variant="text" onClick={() => setOpen(true)}>
        {t("Mashqni ochish", "Open the activity")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{group}</DialogTitle>
          </DialogHeader>
          <ActivitySteps activity={activity} missed={missed} />
          <Button onClick={() => window.print()}>
            <Printer aria-hidden />
            {t("Chop etish", "Print")}
          </Button>
        </DialogContent>
      </Dialog>
      {open && (
        <PrintSheet>
          <p className="mb-4">{group}</p>
          <ActivitySteps activity={activity} missed={missed} />
        </PrintSheet>
      )}
    </div>
  );
}
