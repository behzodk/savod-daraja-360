import { Section } from "./Section";
import { StoredRhythm } from "./StoredRhythm";
import { QueryStates, SaveError } from "@/components/class/States";
import { Checkbox } from "@/components/ui/checkbox";
import { useT } from "@/lib/i18n";
import { useProfile, useSaveProfile } from "@/lib/queries";

export function ConsentSection() {
  const t = useT();
  const profile = useProfile();
  const save = useSaveProfile();

  return (
    <Section title={t("Ovoz yozuvlari", "Recordings")}>
      <QueryStates queries={[profile]}>
        {() => (
          <>
            <label className="flex min-h-11 cursor-pointer items-start gap-3">
              <Checkbox
                className="mt-0.5"
                checked={!!profile.data!.speechConsentAt}
                disabled={save.isPending}
                aria-describedby="consent-hint"
                onCheckedChange={(on) =>
                  save.mutate({
                    ...profile.data!,
                    speechConsentAt: on === true ? new Date().toISOString() : null,
                  })
                }
              />
              <span>
                {t(
                  "Xatolarni qidirish uchun yozuvni ElevenLabs xizmatiga yuborishga ruxsat",
                  "Allow recordings to be sent to ElevenLabs to look for errors",
                )}
              </span>
            </label>
            <p id="consent-hint" className="text-small text-ink-soft">
              {t(
                "Har safar o‘zingiz tugmani bosganda yuboriladi, o‘z-o‘zidan yuborilmaydi.",
                "Sent only when you press the button, never automatically.",
              )}
            </p>
            <SaveError error={save.error} />
            <StoredRhythm />
          </>
        )}
      </QueryStates>
    </Section>
  );
}
