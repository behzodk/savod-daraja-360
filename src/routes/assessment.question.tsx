import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Mic, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { AudioRecorder } from "@/components/savod/AudioRecorder";
import { Notice } from "@/components/savod/Notice";
import { Working } from "@/components/savod/Working";
import { passages, students } from "@/lib/savod/data";
import { transcribeAudio } from "@/lib/savod/speech.functions";
import { buildAssessmentFromProfile, useSavod } from "@/lib/savod/store";

export const Route = createFileRoute("/assessment/question")({
  component: Question,
});

function Question() {
  const navigate = useNavigate();
  const { draft, saveResult } = useSavod();
  const passage = passages.find((p) => p.id === draft.passageId) ?? passages[0];
  const student = students.find((s) => s.id === draft.studentId) ?? students[0];

  const [mode, setMode] = useState("mic");
  const [transcribing, setTranscribing] = useState(false);
  const [transcribeError, setTranscribeError] = useState(false);
  const [text, setText] = useState("");
  const [met, setMet] = useState<string[]>([]);

  const handleRecordingComplete = async (blob: Blob) => {
    setTranscribing(true);
    setTranscribeError(false);
    try {
      const form = new FormData();
      form.append("audio", blob, "answer.webm");
      form.append("languageCode", "uz");
      const result = await transcribeAudio({ data: form });
      setText(result.text);
    } catch (err) {
      console.error(err);
      setTranscribeError(true);
    }
    setTranscribing(false);
    // The transcript is reviewed in the same field the teacher can type into.
    setMode("text");
  };

  const submit = () => {
    const result = {
      ...buildAssessmentFromProfile(draft, student.id, student.name, passage.id),
      inferenceTranscript: text,
      inferenceCriteria: passage.inferenceRubric.map((criterion, i) => ({
        id: `r${i + 1}`,
        text: criterion,
        detected: met.includes(criterion),
      })),
    };
    saveResult(result);
    navigate({ to: "/assessment/result", search: { id: result.id } });
  };

  if (transcribing) return <Working title="Nutq matnga aylantirilmoqda" />;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-reading text-2xl leading-snug font-normal tracking-normal sm:text-3xl sm:leading-snug">
        {passage.inferenceQuestion}
      </h1>
      <p className="mt-4 text-muted-foreground">
        Javob matnda aynan yozilmagan. O‘qigan voqeangizga asoslanib xulosa qiling.
      </p>

      <Tabs value={mode} onValueChange={setMode} className="mt-8">
        <TabsList className="grid h-auto w-full grid-cols-2 sm:inline-grid sm:w-auto">
          <TabsTrigger value="mic" className="h-11 gap-2">
            <Mic className="size-4" aria-hidden /> Ovoz bilan javob
          </TabsTrigger>
          <TabsTrigger value="text" className="h-11 gap-2">
            <Pencil className="size-4" aria-hidden /> Yozma javob
          </TabsTrigger>
        </TabsList>
        <TabsContent value="mic" className="mt-4">
          <AudioRecorder
            maxSeconds={45}
            onComplete={(blob) => void handleRecordingComplete(blob)}
          />
        </TabsContent>
        <TabsContent value="text" className="mt-4">
          {transcribeError && (
            <Notice tone="help" className="mb-4">
              Nutqni matnga aylantirib bo‘lmadi. Javobni qo‘lda yozing yoki qayta yozib oling.
            </Notice>
          )}
          <label htmlFor="answer" className="text-lg font-bold">
            Bolaning javobi
          </label>
          <Textarea
            id="answer"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Bolaning javobini yozing"
            className="mt-2 min-h-28 bg-card text-base leading-relaxed"
          />
        </TabsContent>
      </Tabs>

      {mode === "text" && (
        <>
          <fieldset className="mt-8">
            <legend className="text-lg font-bold">Javobda nima bor?</legend>
            <p className="mt-1 text-sm text-muted-foreground">
              Mazmunini baholang. Boladan aynan bir xil jumla kutilmaydi.
            </p>
            <div className="mt-3 divide-y rounded-lg border bg-card">
              {passage.inferenceRubric.map((criterion) => (
                <label
                  key={criterion}
                  className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2 hover:bg-muted has-checked:bg-accent"
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0"
                    checked={met.includes(criterion)}
                    onChange={(e) =>
                      setMet(
                        e.target.checked ? [...met, criterion] : met.filter((m) => m !== criterion),
                      )
                    }
                  />
                  {criterion}
                </label>
              ))}
            </div>
          </fieldset>
          <Button size="lg" className="mt-8" onClick={submit}>
            Natijani ko‘rish <ArrowRight aria-hidden />
          </Button>
        </>
      )}
    </div>
  );
}
