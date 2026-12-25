import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/savod/Notice";
import { ScoreBadge } from "@/components/savod/ScoreBadge";
import { students, passages } from "@/lib/savod/data";
import { formatDate, skills } from "@/lib/savod/labels";
import { useSavod } from "@/lib/savod/store";

export const Route = createFileRoute("/assessment/setup")({
  component: Setup,
});

function Setup() {
  const navigate = useNavigate();
  const { draft, setDraft, startDraft } = useSavod();
  const [micState, setMicState] = useState<"idle" | "checking" | "ready" | "denied">("idle");
  const [level, setLevel] = useState(0);
  const stopCheckRef = useRef<() => void>(() => {});
  useEffect(() => () => stopCheckRef.current(), []);

  const student = students.find((s) => s.id === draft.studentId) ?? students[0];

  const checkMic = async () => {
    stopCheckRef.current();
    setMicState("checking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicState("ready");
      const Ctx =
        (
          window as unknown as {
            AudioContext: typeof AudioContext;
            webkitAudioContext: typeof AudioContext;
          }
        ).AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let raf = 0;
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 2.4));
        raf = requestAnimationFrame(loop);
      };
      loop();
      const timer = window.setTimeout(() => stopCheckRef.current(), 5000);
      stopCheckRef.current = () => {
        stopCheckRef.current = () => {};
        clearTimeout(timer);
        cancelAnimationFrame(raf);
        ctx.close().catch(() => {});
        stream.getTracks().forEach((t) => t.stop());
        setLevel(0);
      };
    } catch {
      setMicState("denied");
    }
  };

  const begin = () => {
    startDraft();
    navigate({ to: "/assessment/reading" });
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-bold">Baholashni boshlash</h1>
      <p className="mt-2 text-muted-foreground">
        O‘quvchini va matnni tanlang, so‘ng mikrofonni tekshirib baholashni boshlang.
      </p>

      <section className="mt-10 grid gap-x-8 gap-y-3 sm:grid-cols-[14rem_1fr]">
        <label htmlFor="student" className="text-lg font-bold sm:pt-2">
          O‘quvchi
        </label>
        <div>
          <select
            id="student"
            value={draft.studentId}
            onChange={(e) => setDraft({ studentId: e.target.value })}
            className="h-12 w-full rounded-md border border-input bg-card px-3"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span>
              {student.classroom}, {student.age} yosh
            </span>
            <span>Oxirgi baholash: {formatDate(student.lastAssessmentDate)}</span>
            {student.scores &&
              skills.map((s) => (
                <span key={s.key} className="flex items-center gap-1.5">
                  {s.label} <ScoreBadge value={student.scores![s.key]} />
                </span>
              ))}
          </div>
        </div>
      </section>

      <fieldset className="mt-10 grid gap-x-8 gap-y-3 border-t pt-8 sm:grid-cols-[14rem_1fr]">
        <legend className="sr-only">Matn</legend>
        <h2 className="text-lg font-bold sm:pt-3">Matn</h2>
        <div className="divide-y rounded-lg border bg-card">
          {passages.map((p) => (
            <label
              key={p.id}
              className="flex cursor-pointer items-start gap-3 px-4 py-4 first:rounded-t-lg last:rounded-b-lg hover:bg-muted has-checked:bg-accent"
            >
              <input
                type="radio"
                name="passage"
                className="mt-1 size-4 shrink-0"
                checked={draft.passageId === p.id}
                onChange={() => setDraft({ passageId: p.id })}
              />
              <span className="flex-1">
                <span className="block font-semibold">{p.title}</span>
                <span className="block text-sm text-muted-foreground">
                  Mavzu: {p.topic}. Ko‘nikma: {p.skill}
                </span>
              </span>
              <span className="text-right text-sm whitespace-nowrap text-muted-foreground">
                {p.grade}-sinf
                <br />
                {p.wordCount} so‘z
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <section className="mt-10 grid gap-x-8 gap-y-3 border-t pt-8 sm:grid-cols-[14rem_1fr]">
        <h2 className="text-lg font-bold">Mikrofon</h2>
        <div>
          <p className="max-w-[60ch] text-muted-foreground">
            Baholashni tinch xonada o‘tkazing. Mikrofon bolaning ovozini aniq eshitishi kerak.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <Button variant="outline" onClick={checkMic} disabled={micState === "checking"}>
              <Mic aria-hidden /> Mikrofonni tekshirish
            </Button>
            <p role="status" className="text-sm">
              {micState === "ready" && (
                <span className="flex items-center gap-2 font-medium text-good">
                  <Check className="size-4" aria-hidden />
                  {level > 0 ? "Gapiring, chiziq harakatlanishi kerak" : "Mikrofon tayyor"}
                </span>
              )}
              {micState === "checking" && "Mikrofon ulanmoqda. Brauzerda ruxsat bering."}
            </p>
          </div>
          {micState === "ready" && (
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className="h-full origin-left bg-primary"
                style={{ transform: `scaleX(${level})` }}
              />
            </div>
          )}
          {micState === "denied" && (
            <Notice tone="help" className="mt-4">
              Mikrofondan foydalanishga ruxsat berilmadi. Brauzer sozlamalarini tekshiring.
            </Notice>
          )}
        </div>
      </section>

      <div className="mt-10 border-t pt-8 sm:pl-64">
        <Button size="lg" onClick={begin} className="w-full sm:w-auto">
          O‘qish bosqichiga o‘tish <ArrowRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
