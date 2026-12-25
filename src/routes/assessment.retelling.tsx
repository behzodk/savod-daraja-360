import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AudioRecorder } from "@/components/savod/AudioRecorder";
import { ConceptMap } from "@/components/savod/ConceptMap";
import { Notice } from "@/components/savod/Notice";
import { Working } from "@/components/savod/Working";
import { demoProfiles, passages } from "@/lib/savod/data";
import { hasConceptAnalysis } from "@/lib/savod/labels";
import { transcribeAudio } from "@/lib/savod/speech.functions";
import { useSavod } from "@/lib/savod/store";

export const Route = createFileRoute("/assessment/retelling")({
  component: Retelling,
});

type Stage = "transition" | "recording" | "processing" | "review";

function Retelling() {
  const navigate = useNavigate();
  const { draft, setDraft } = useSavod();
  const profile = demoProfiles.find((p) => p.id === draft.demoProfileId) ?? demoProfiles[0];
  const passage = passages.find((p) => p.id === draft.passageId) ?? passages[0];

  const [stage, setStage] = useState<Stage>("transition");
  const [transcribeError, setTranscribeError] = useState(false);

  useEffect(() => {
    if (stage !== "transition") return;
    const t = setTimeout(() => setStage("recording"), 1800);
    return () => clearTimeout(t);
  }, [stage]);

  const handleRecordingComplete = async (blob: Blob) => {
    setStage("processing");
    setTranscribeError(false);
    try {
      const form = new FormData();
      form.append("audio", blob, "retelling.webm");
      form.append("languageCode", "uz");
      const result = await transcribeAudio({ data: form });
      setDraft({ retellingTranscript: result.text });
    } catch (err) {
      console.error(err);
      setTranscribeError(true);
      setDraft({ retellingTranscript: "" });
    }
    setStage("review");
  };

  if (stage === "transition") {
    return (
      <div className="m-auto max-w-2xl px-4 py-12 text-center motion-safe:animate-in motion-safe:fade-in">
        <h1 className="text-3xl font-bold sm:text-4xl">Endi matn ekrandan olib tashlanadi.</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          O‘qigan voqeangizni o‘z so‘zlaringiz bilan aytib bering.
        </p>
      </div>
    );
  }

  if (stage === "processing") return <Working title="Qayta hikoya tahlil qilinmoqda" />;

  if (stage === "recording") {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold">Voqeani o‘z so‘zlaringiz bilan aytib bering</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Har bir so‘zni eslash shart emas. Muhim voqealar va ular nima sababdan sodir bo‘lganini
          tushuntiring.
        </p>
        <div className="mt-8">
          <AudioRecorder
            maxSeconds={90}
            onComplete={(blob) => void handleRecordingComplete(blob)}
          />
        </div>
        <div className="mt-3 text-center">
          <Button
            variant="link"
            onClick={() => {
              setDraft({ retellingTranscript: profile.retellingTranscript });
              setStage("review");
            }}
          >
            Yozuvni o‘tkazib yuborish (namuna javob bilan)
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Qayta hikoya tahlili</h1>
      {transcribeError && (
        <Notice tone="help" className="mt-6">
          Nutqni matnga aylantirib bo‘lmadi. Bolaning hikoyasini qo‘lda yozing yoki{" "}
          <button className="font-semibold underline" onClick={() => setStage("recording")}>
            qayta yozib oling
          </button>
          .
        </Notice>
      )}

      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <section>
          <label htmlFor="retelling" className="text-lg font-bold">
            Bolaning hikoyasi
          </label>
          <p id="retelling-hint" className="mt-1 text-sm text-muted-foreground">
            Noto‘g‘ri aniqlangan so‘zlarni tuzatishingiz mumkin.
          </p>
          <Textarea
            id="retelling"
            aria-describedby="retelling-hint"
            value={draft.retellingTranscript ?? ""}
            onChange={(e) => setDraft({ retellingTranscript: e.target.value })}
            className="mt-3 min-h-48 bg-card text-base leading-relaxed"
          />
        </section>

        <section>
          <h2 className="text-lg font-bold">Voqealar va sabablar</h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            Namuna tahlil: hozircha hikoya matniga qarab o‘zgarmaydi.
          </p>
          <ConceptMap passage={passage} analysis={profile} />
        </section>
      </div>

      {hasConceptAnalysis(passage, profile) && profile.missingRelations.length > 0 && (
        <Notice className="mt-8">
          Voqealarning bir qismi eslab qolingan, lekin sabab-natija bog‘lanishi to‘liq aytilmagan.
        </Notice>
      )}

      <Button size="lg" className="mt-8" onClick={() => navigate({ to: "/assessment/question" })}>
        Mantiqiy savolga o‘tish <ArrowRight aria-hidden />
      </Button>
    </div>
  );
}
