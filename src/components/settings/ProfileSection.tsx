import { useState, type FormEvent } from "react";

import { Section } from "./Section";
import { QueryStates, SaveError } from "@/components/class/States";
import { LeaveGuard } from "@/components/LeaveGuard";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useT } from "@/lib/i18n";
import { useProfile, useSaveProfile } from "@/lib/queries";
import { LIMITS, type Profile } from "@/lib/types";

export function ProfileSection() {
  const t = useT();
  const profile = useProfile();
  return (
    <Section title={t("Siz", "You")}>
      <QueryStates queries={[profile]}>{() => <ProfileForm profile={profile.data!} />}</QueryStates>
    </Section>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const t = useT();
  const save = useSaveProfile();
  const [fullName, setFullName] = useState(profile.fullName);
  const [school, setSchool] = useState(profile.school);

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate({ ...profile, fullName: fullName.trim(), school: school.trim() });
  }

  return (
    <form onSubmit={submit} className="flex flex-col items-start gap-3">
      <Field label={t("Ism va familiya", "Full name")} className="w-full">
        <Input
          value={fullName}
          maxLength={LIMITS.personName}
          autoComplete="name"
          onChange={(e) => {
            setFullName(e.target.value);
            save.reset();
          }}
        />
      </Field>
      <Field label={t("Maktab (ixtiyoriy)", "School (optional)")} className="w-full">
        <Input
          value={school}
          maxLength={LIMITS.school}
          onChange={(e) => {
            setSchool(e.target.value);
            save.reset();
          }}
        />
      </Field>
      <LeaveGuard
        dirty={fullName.trim() !== profile.fullName || school.trim() !== profile.school}
      />
      <SaveError error={save.error} />
      <div className="flex items-center gap-3">
        <Button type="submit" busy={save.isPending} busyLabel={t("Saqlanmoqda…", "Saving…")}>
          {t("Saqlash", "Save")}
        </Button>
        <span role="status" className="text-small text-ink-soft">
          {save.isSuccess && t("Saqlandi", "Saved")}
        </span>
      </div>
    </form>
  );
}
