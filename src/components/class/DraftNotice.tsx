import { useEffect, useState } from "react";

import { ListenButton } from "./UpNext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Notice } from "@/components/Notice";
import { accountId } from "@/components/settings/account";
import { Button } from "@/components/ui/button";
import { clearDraft, loadDraft } from "@/lib/draft";
import { useT } from "@/lib/i18n";
import { useSpace } from "@/lib/space";
import type { Student } from "@/lib/types";

/** Sessions that were started and not saved, above everything else. */
export function DraftNotice({ pupils }: { pupils: Student[] }) {
  const t = useT();
  const space = useSpace();
  const [userId, setUserId] = useState(space === "demo" ? "demo" : "");
  const [, setVersion] = useState(0);
  const [discarding, setDiscarding] = useState<Student | null>(null);

  useEffect(() => {
    if (space === "app") void accountId().then(setUserId);
  }, [space]);

  if (!userId) return null;
  const unfinished = pupils.filter((p) => loadDraft(space, userId, p.id));

  return (
    <>
      {unfinished.map((pupil) => (
        <Notice
          key={pupil.id}
          className="mb-4 rounded-action bg-[#fff3d7] text-small"
          action={
            <div className="flex flex-wrap gap-2">
              <ListenButton studentId={pupil.id} className="bg-[#6142ca] text-small">
                {t("Davom ettirish", "Continue")}
              </ListenButton>
              <Button
                variant="text"
                className="text-small text-ink-soft"
                onClick={() => setDiscarding(pupil)}
              >
                {t("O‘chirib tashlash", "Discard")}
              </Button>
            </div>
          }
        >
          {t(
            `${pupil.name} bilan boshlangan tinglash tugallanmagan.`,
            `The session with ${pupil.name} is unfinished.`,
          )}
        </Notice>
      ))}
      <ConfirmDialog
        open={discarding !== null}
        onOpenChange={(open) => !open && setDiscarding(null)}
        title={t("Tugallanmagan tinglash o‘chirilsinmi?", "Discard the unfinished session?")}
        text={t("Belgilaringiz saqlanmaydi.", "Your marks will not be kept.")}
        verb={t("O‘chirib tashlash", "Discard")}
        onConfirm={() => {
          if (discarding) clearDraft(space, userId, discarding.id);
          setDiscarding(null);
          setVersion((v) => v + 1);
        }}
      />
    </>
  );
}
