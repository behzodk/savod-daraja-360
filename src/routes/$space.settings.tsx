import { createFileRoute } from "@tanstack/react-router";

import { PAGE } from "@/components/class/States";
import { LangToggle } from "@/components/LangToggle";
import { ClassSection } from "@/components/settings/ClassSection";
import { ConsentSection } from "@/components/settings/ConsentSection";
import { DataSection } from "@/components/settings/DataSection";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { Section } from "@/components/settings/Section";
import { useT } from "@/lib/i18n";
import { useSpace } from "@/lib/space";

export const Route = createFileRoute("/$space/settings")({
  component: SettingsRoute,
});

function SettingsRoute() {
  const t = useT();
  const app = useSpace() === "app";
  return (
    <main className={PAGE}>
      <h1 className="type-title">{t("Sozlamalar", "Settings")}</h1>
      <div className="mt-8 flex flex-col gap-12">
        {!app && (
          <p>
            {t(
              "Namuna sinfda hisob sozlamalari yo‘q.",
              "The sample class has no account settings.",
            )}
          </p>
        )}
        {app && <ProfileSection />}
        <ClassSection />
        <Section title={t("Til", "Language")}>
          <LangToggle />
        </Section>
        <ConsentSection />
        {app && <DataSection />}
      </div>
    </main>
  );
}
