/**
 * The analysis of a recording, told as it is: sent, waiting, arrived, nothing heard, failed.
 * No stages, no percentage. Only in the signed-in product; the recording leaves the page on the
 * teacher's word, and only then.
 */
import { useEffect, useState } from "react";

import { Recorded } from "./LiveRow";
import type { ErrorSearchState, SearchCode, SearchResult } from "./useErrorSearch";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Notice } from "@/components/Notice";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { useProfile, useSaveProfile } from "@/lib/queries";
import { speechAvailable } from "@/lib/speech.functions";

function message(code: SearchCode, t: (uz: string, en: string) => string): string {
  switch (code) {
    case "not-configured":
      return t(
        "Yozuvni tahlil qilish hozircha yoqilmagan.",
        "Analysing the recording is not available yet.",
      );
    case "unauthenticated":
      return t(
        "Hisobingizga qaytadan kiring. Belgilaringiz saqlanib turibdi.",
        "Please log in again. Your marks are kept.",
      );
    case "service-limit":
      return t(
        "Bugun xizmat band. Hozir o‘zingiz eshitib belgilang.",
        "The service is full today. For now, listen and mark yourself.",
      );
    case "bad-audio":
      return t(
        "Bu yozuvni tahlil qilib bo‘lmaydi. O‘zingiz eshitib belgilang.",
        "This recording cannot be analysed. Listen and mark it yourself.",
      );
    case "offline":
      return t(
        "Internet yo‘q. O‘zingiz eshitib belgilashingiz mumkin.",
        "You are offline. You can still listen and mark.",
      );
    case "daily-limit":
      return t(
        "Bugungi tekshirishlar tugadi. Ertaga yana ishlaydi. Hozir o‘zingiz eshitib belgilang.",
        "Today’s checks are used up. They return tomorrow. For now, listen and mark yourself.",
      );
    case "nothing-heard":
      return t(
        "Yozuvda matnga o‘xshash nutq topilmadi. Natija chiqarilmadi. Qayta eshitib, o‘zingiz belgilang.",
        "No speech matching the text was found. No result was made. Listen again and mark it yourself.",
      );
    case "too-long":
    case "too-large":
      return t(
        "Yozuv juda uzun, uni yuborib bo‘lmaydi. O‘zingiz eshitib belgilang.",
        "The recording is too long to send. Listen and mark it yourself.",
      );
    default:
      return t(
        "Tahlil ishlamadi, natija yo‘q. Belgilaringiz joyida, qo‘lda davom eting.",
        "The analysis failed, so there is no result from it. Your marks are safe; carry on by hand.",
      );
  }
}

/** Whole seconds since `since`, counted while it is set. */
function useSeconds(since: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === null) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [since]);
  return since === null ? 0 : Math.max(0, Math.floor((now - since) / 1000));
}

/** What an analysis may say. It never says that the reading was correct. */
export function AnalysisStatus({
  searching,
  seconds,
  result,
  open,
  end,
  levels,
}: {
  searching: boolean;
  /** Waited so far. */
  seconds: number;
  result: SearchResult | null;
  /** Proposals still to look at. */
  open: number;
  /** The last word the child read, or the last word of the text. */
  end: number;
  levels: number[];
}) {
  const t = useT();
  const words = result && !("code" in result) ? result.lastWord + 1 : 0;

  function told() {
    if (searching) {
      return (
        <p className="text-small">
          {t(
            "Yozuv yuborildi, javob kutilmoqda. Belgilashda davom etishingiz mumkin.",
            "The recording was sent; waiting for the answer. You can keep marking.",
          )}
        </p>
      );
    }
    if (!result) return null;
    if ("code" in result) return <Notice>{message(result.code, t)}</Notice>;
    return (
      <div className="flex flex-col gap-2 rounded-action border border-rule bg-leaf p-3 text-small">
        <p>
          {t(
            `${words} so‘zdan ${result.timed} tasining vaqti aniqlandi. ${result.stops} joyda to‘xtagan.`,
            `The time of ${result.timed} of ${words} words was found. ${result.stops} ${result.stops === 1 ? "stop" : "stops"}.`,
          )}{" "}
          {open > 0 &&
            t(`${open} ta so‘zni siz ko‘rib chiqing.`, `${open} words for you to look at.`)}
        </p>
        {result.lastWord < end ? (
          <p>
            {t(
              "Matnning oxirgi qismini yozuv bilan solishtirib bo‘lmadi. O‘sha joyni o‘zingiz eshiting.",
              "The end of the reading could not be compared with the text. Listen to that part yourself.",
            )}
          </p>
        ) : (
          result.found === 0 && (
            <p>
              {t(
                "Dastur mos kelmagan so‘z topmadi. Bu xatosiz o‘qidi degani emas.",
                "The program found no mismatches. That does not mean there were no errors.",
              )}
            </p>
          )
        )}
      </div>
    );
  }

  return (
    <div
      className={
        searching
          ? "flex flex-col gap-2 rounded-action border border-rule bg-leaf p-3"
          : result
            ? undefined
            : "sr-only"
      }
    >
      {searching && <Recorded levels={levels} />}
      {/* Always here, so that what arrives in it is announced. */}
      <div role="status">{told()}</div>
      {/* Outside it: a number that changes every second is not read out. */}
      {searching && (
        <p aria-hidden="true" className="text-small tabular-nums">
          {t(`${seconds} soniya`, `${seconds} seconds`)}
        </p>
      )}
    </div>
  );
}

export function Analysis({
  space,
  search,
  open,
  end,
  levels,
}: {
  /** Held by the session, so it outlives this step. */
  space: "app" | "demo";
  search: ErrorSearchState;
  open: number;
  end: number;
  levels: number[];
}) {
  const t = useT();
  const profile = useProfile();
  const saveProfile = useSaveProfile();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [asking, setAsking] = useState(false);
  const { result, searching, since, run } = search;
  const seconds = useSeconds(searching ? since : null);
  const done = result !== null && !("code" in result);

  useEffect(() => {
    if (space === "demo") return;
    let alive = true;
    speechAvailable().then(
      (value) => alive && setAvailable(value.available),
      () => alive && setAvailable(false),
    );
    return () => {
      alive = false;
    };
  }, [space]);

  const needsConsent = result !== null && "code" in result && result.code === "no-consent";
  const { refetch } = profile;
  useEffect(() => {
    if (!needsConsent) return;

    void refetch();
    setAsking(true);
  }, [needsConsent, refetch]);

  async function agree() {
    try {
      await saveProfile.mutateAsync({
        ...profile.data!,
        speechConsentAt: new Date().toISOString(),
      });
    } catch {
      return;
    }
    setAsking(false);
    void run();
  }

  if (done && result.lastWord === end && result.found > 0)
    return (
      <p role="status" className="text-small">
        {open
          ? t(`${open} ta so‘zni tekshiring.`, `Review ${open} flagged words.`)
          : t(
              "Belgilangan joylarni va qolgan so‘zlarni tekshiring.",
              "Check the marks and the remaining words.",
            )}
      </p>
    );
  return (
    <div className="flex flex-col gap-2">
      {(space === "demo" || available === false) && (
        <p className="text-small">
          {space === "demo"
            ? t(
                "Namuna sinfda yozuv avtomatik tekshirilmaydi. Yozuvni eshitib, xatolarni o‘zingiz belgilang.",
                "The sample class does not check recordings automatically. Listen and mark the errors yourself.",
              )
            : message("not-configured", t)}
        </p>
      )}
      {available && !done && (
        <>
          <Button
            busy={searching}
            disabled={!profile.data}
            onClick={() =>
              profile.data?.speechConsentAt && !needsConsent ? void run() : setAsking(true)
            }
          >
            {t("ElevenLabs orqali tekshirish", "Check with ElevenLabs")}
          </Button>
          <p className="text-small text-ink-soft">
            {t(
              "Dastur mos kelmagan so‘zlarni qalamda belgilaydi. Qaysi biri xato ekanini siz hal qilasiz. U xatolarni o‘tkazib yuborishi ham mumkin.",
              "The program marks words that do not match in pencil. You decide which are errors. It can also miss errors.",
            )}
          </p>
        </>
      )}
      <AnalysisStatus
        searching={searching}
        seconds={seconds}
        result={result}
        open={open}
        end={end}
        levels={levels}
      />
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={t(
          "Yozuvni boshqa xizmatga yuborishga rozimisiz?",
          "Send recordings to another service?",
        )}
        text={t(
          "Bolaning ovozi matnga aylantirish uchun ElevenLabs xizmatiga yuboriladi. Ismi yuborilmaydi. Bu ruxsatni sozlamalardan istalgan payt bekor qilasiz. Maktabingiz yoki ota-ona roziligi kerak bo‘lsa, avval uni oling.",
          "The child’s voice is sent to ElevenLabs to be turned into text. The name is not sent. You can withdraw this in settings at any time. If your school or the parents must agree, ask them first.",
        )}
        verb={t("Roziman, yuborilsin", "I agree, send it")}
        busyVerb={t("Saqlanmoqda…", "Saving…")}
        busy={saveProfile.isPending}
        error={
          saveProfile.isError
            ? t(
                "Saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring.",
                "Not saved. Check your connection and try again.",
              )
            : undefined
        }
        onConfirm={() => void agree()}
      />
    </div>
  );
}
