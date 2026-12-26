import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatClock, wholeSeconds } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { LIMITS } from "@/lib/types";

/** The reading time, correctable when the clock was stopped too late. */
export function TimeField({
  seconds,
  onSeconds,
  defaultOpen = false,
}: {
  seconds: number;
  onSeconds: (seconds: number) => void;
  defaultOpen?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(defaultOpen);
  const total = wholeSeconds(seconds);
  const set = (minutes: number, rest: number) =>
    onSeconds(Math.min(LIMITS.seconds, Math.max(0, minutes * 60 + rest)));
  const number = (value: string) => Math.max(0, Math.floor(Number(value) || 0));

  if (!open) {
    return (
      <p className="flex flex-wrap items-center gap-x-3">
        <span>
          {t("O‘qish vaqti", "Reading time")}:{" "}
          <span className="tabular-nums">
            {seconds > 0 ? formatClock(seconds) : t("o‘lchanmagan", "not timed")}
          </span>
        </span>
        <Button variant="text" onClick={() => setOpen(true)}>
          {t("O‘zgartirish", "Change")}
        </Button>
      </p>
    );
  }
  return (
    <fieldset className="flex flex-wrap items-end gap-2">
      <legend className="mb-1">{t("O‘qish vaqti", "Reading time")}</legend>
      <label className="flex w-20 flex-col text-small">
        {t("Daqiqa", "Minutes")}
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={30}
          value={Math.floor(total / 60)}
          onChange={(e) => set(number(e.target.value), total % 60)}
        />
      </label>
      <label className="flex w-20 flex-col text-small">
        {t("Soniya", "Seconds")}
        <Input
          type="number"
          inputMode="numeric"
          min={0}
          max={59}
          value={total % 60}
          onChange={(e) => set(Math.floor(total / 60), Math.min(59, number(e.target.value)))}
        />
      </label>
      <Button variant="secondary" onClick={() => setOpen(false)}>
        {t("Tayyor", "Done")}
      </Button>
    </fieldset>
  );
}
