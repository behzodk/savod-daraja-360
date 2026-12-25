import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Mic, Pause, Play, RotateCcw, Square } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { students, passages } from "@/lib/savod/data";
import { useSavod } from "@/lib/savod/store";
import type { PassageWord, WordStatus } from "@/lib/savod/types";
import { AudioWaveform } from "@/components/savod/AudioWaveform";
import { Notice } from "@/components/savod/Notice";
import { ReadingPassage } from "@/components/savod/ReadingPassage";
import { Working } from "@/components/savod/Working";
import { transcribeAudio } from "@/lib/savod/speech.functions";
import { alignTranscript } from "@/lib/savod/align";

export const Route = createFileRoute("/assessment/reading")({
  component: Reading,
});

type Phase = "instructions" | "countdown" | "active" | "paused" | "processing" | "done";

function emptyWords(passageId: string, words: { text: string }[]): PassageWord[] {
  return words.map((w, i) => ({
    id: `${passageId}-${i}`,
    text: w.text,
    index: i,
    status: "unread" as WordStatus,
  }));
}

function Reading() {
  const navigate = useNavigate();
  const { draft, setDraft } = useSavod();
  const student = students.find((s) => s.id === draft.studentId) ?? students[0];
  const passage = passages.find((p) => p.id === draft.passageId) ?? passages[0];

  const [phase, setPhase] = useState<Phase>("instructions");
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const [micError, setMicError] = useState<string | null>(null);
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [restartOpen, setRestartOpen] = useState(false);
  const [words, setWords] = useState<PassageWord[]>(() => emptyWords(passage.id, passage.words));
  const [wordsPerMinute, setWordsPerMinute] = useState(0);

  const startRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const lastBlobRef = useRef<Blob | null>(null);
  const pauseAccumRef = useRef<number>(0);
  const pauseStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== "active") return;
    const tick = () => {
      const now = performance.now();
      const sec = (now - startRef.current - pauseAccumRef.current) / 1000;
      setElapsed(sec);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [phase]);

  const releaseMic = () => {
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  useEffect(() => releaseMic, []);

  // Requests the mic and starts the live level meter, without starting the recorder yet.
  const acquireMic = async (): Promise<boolean> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const Ctx =
        (
          window as unknown as {
            AudioContext: typeof AudioContext;
            webkitAudioContext: typeof AudioContext;
          }
        ).AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 2.4));
        if (audioCtxRef.current) requestAnimationFrame(loop);
      };
      loop();
      return true;
    } catch {
      return false;
    }
  };

  const startCountdown = async () => {
    setMicError(null);
    setTranscribeError(null);
    const ok = await acquireMic();
    if (!ok) {
      setMicError(
        "Mikrofondan foydalanishga ruxsat berilmadi. Brauzer sozlamalaridan mikrofon ruxsatini yoqing.",
      );
      return;
    }
    setCountdown(3);
    setPhase("countdown");
  };

  const beginActive = () => {
    const stream = streamRef.current;
    if (stream) {
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      audioChunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) audioChunksRef.current.push(e.data);
      };
      rec.start(100);
    }
    startRef.current = performance.now();
    pauseAccumRef.current = 0;
    setPhase("active");
  };

  useEffect(() => {
    if (phase !== "countdown") return;
    if (countdown <= 0) {
      beginActive();
      return;
    }
    const id = setTimeout(() => setCountdown((c) => c - 1), 800);
    return () => clearTimeout(id);
  }, [phase, countdown]);

  const togglePause = () => {
    if (phase === "active") {
      recorderRef.current?.pause();
      pauseStartRef.current = performance.now();
      setPhase("paused");
    } else if (phase === "paused") {
      recorderRef.current?.resume();
      if (pauseStartRef.current) {
        pauseAccumRef.current += performance.now() - pauseStartRef.current;
        pauseStartRef.current = null;
      }
      setPhase("active");
    }
  };

  const stopRecorder = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      const rec = recorderRef.current;
      if (!rec || rec.state === "inactive") {
        resolve(audioChunksRef.current.length ? new Blob(audioChunksRef.current) : null);
        return;
      }
      rec.onstop = () => {
        resolve(new Blob(audioChunksRef.current, { type: rec.mimeType || "audio/webm" }));
      };
      rec.stop();
    });

  const runTranscription = async (blob: Blob) => {
    setTranscribeError(null);
    setPhase("processing");
    try {
      const form = new FormData();
      form.append("audio", blob, "reading.webm");
      form.append("languageCode", "uz");
      const result = await transcribeAudio({ data: form });
      const aligned = alignTranscript(
        passage.words.map((w) => w.text),
        result.words,
      );
      const finalWords: PassageWord[] = passage.words.map((w, i) => ({
        id: `${passage.id}-${i}`,
        text: w.text,
        index: i,
        ...aligned[i],
      }));
      setWords(finalWords);
      const correctCount = finalWords.filter((w) => w.status === "correct").length;
      const wpm = elapsed > 1 ? Math.round((correctCount / elapsed) * 60) : 0;
      setWordsPerMinute(wpm);
      setDraft({ words: finalWords, durationSeconds: elapsed, wordsPerMinute: wpm });
    } catch (err) {
      console.error(err);
      setTranscribeError(
        "Nutqni matnga aylantirib bo‘lmadi. Yozuv saqlanib turibdi, qayta urinib ko‘ring.",
      );
    }
    setPhase("done");
  };

  const finishReading = async () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setPhase("processing");
    const blob = await stopRecorder();
    releaseMic();

    if (!blob || blob.size < 1000) {
      setTranscribeError("Ovoz yozib olinmadi. Mikrofonni tekshirib, qaytadan urining.");
      setPhase("done");
      return;
    }
    lastBlobRef.current = blob;
    await runTranscription(blob);
  };

  const retryTranscription = () => {
    if (lastBlobRef.current) void runTranscription(lastBlobRef.current);
  };

  const restart = () => {
    releaseMic();
    recorderRef.current = null;
    pauseStartRef.current = null;
    setWords(emptyWords(passage.id, passage.words));
    setElapsed(0);
    setWordsPerMinute(0);
    setTranscribeError(null);
    lastBlobRef.current = null;
    setPhase("instructions");
  };

  const goToRetelling = () => navigate({ to: "/assessment/retelling" });
  const countOf = (status: WordStatus) => words.filter((w) => w.status === status).length;

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(Math.floor(elapsed % 60)).padStart(2, "0");

  return (
    <>
      {phase === "instructions" && (
        <div className="m-auto max-w-2xl px-4 py-12 text-center sm:px-6">
          <p className="text-muted-foreground">
            {student.name}, “{passage.title}”
          </p>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            Matnni odatdagi tezligingizda ovoz chiqarib o‘qing.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Xato qilsangiz, to‘xtamang. O‘qishni davom ettiring.
          </p>
          {micError && (
            <Notice tone="help" className="mt-6">
              {micError}
            </Notice>
          )}
          <Button size="lg" onClick={startCountdown} className="mt-8 h-14 px-8 text-lg">
            <Mic aria-hidden /> O‘qishni boshlash
          </Button>
          <div className="mt-3">
            <Button variant="link" onClick={goToRetelling}>
              Mikrofonsiz davom etish (namuna natija bilan)
            </Button>
          </div>
        </div>
      )}

      {phase === "countdown" && (
        <div role="status" className="m-auto text-center">
          <div
            key={countdown}
            className="text-9xl font-extrabold tabular-nums motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:fade-in"
          >
            {Math.max(1, countdown)}
          </div>
          <p className="mt-4 text-lg text-muted-foreground">Tayyorlaning</p>
        </div>
      )}

      {(phase === "active" || phase === "paused") && (
        <>
          <div className="mx-auto flex max-w-4xl flex-1 items-center px-4 py-8 sm:px-6">
            <h1 className="sr-only">{passage.title}</h1>
            <p className="reading-text text-2xl sm:text-3xl sm:leading-[2]">{passage.text}</p>
          </div>

          <div className="sticky bottom-0 border-t bg-card">
            <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3 sm:px-6">
              <div className="mr-auto text-2xl font-bold tabular-nums">
                <span className="sr-only">Vaqt: </span>
                {mm}:{ss}
              </div>
              <div className="hidden w-40 sm:block">
                <AudioWaveform level={level} active={phase === "active"} bars={20} />
              </div>
              <AlertDialog
                open={restartOpen}
                onOpenChange={(open) => {
                  if (open && phase === "active") togglePause();
                  setRestartOpen(open);
                }}
              >
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Qayta boshlash">
                    <RotateCcw aria-hidden />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>O‘qishni qaytadan boshlaysizmi?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Hozirgi yozuv o‘chiriladi. O‘qish pauzada turibdi.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Bekor qilish</AlertDialogCancel>
                    <AlertDialogAction onClick={restart}>Qaytadan boshlash</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <Button
                variant="outline"
                size="icon"
                onClick={togglePause}
                aria-label={phase === "active" ? "Pauza" : "Davom ettirish"}
              >
                {phase === "active" ? <Pause aria-hidden /> : <Play aria-hidden />}
              </Button>
              <Button onClick={finishReading}>
                <Square aria-hidden /> Tugatish
              </Button>
            </div>
          </div>
        </>
      )}

      {phase === "processing" && <Working title="Nutq matnga aylantirilmoqda" />}

      {phase === "done" && (
        <div className="m-auto w-full max-w-3xl px-4 py-12 sm:px-6">
          <h1 className="text-3xl font-bold">O‘qish bosqichi yakunlandi</h1>
          {transcribeError ? (
            <Notice tone="help" className="mt-6">
              {transcribeError}
            </Notice>
          ) : (
            <>
              <p className="mt-3 text-lg text-muted-foreground">
                {countOf("correct")} ta so‘z to‘g‘ri o‘qildi, {countOf("omitted")} ta tashlab
                ketildi, {countOf("substituted")} ta ehtimol almashtirildi. Taxminiy tezlik:{" "}
                {wordsPerMinute} so‘z/min.
              </p>
              <div className="mt-6 rounded-lg border bg-card p-5 sm:p-6">
                <ReadingPassage words={words} />
              </div>
            </>
          )}
          <p className="mt-6 text-sm text-muted-foreground">
            Yakuniy natija uchala bosqich tugagandan keyin ko‘rsatiladi.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {transcribeError && lastBlobRef.current && (
              <Button size="lg" onClick={retryTranscription}>
                Qayta urinib ko‘rish
              </Button>
            )}
            {transcribeError && !lastBlobRef.current && (
              <Button size="lg" onClick={restart}>
                Qaytadan o‘qish
              </Button>
            )}
            <Button
              size="lg"
              variant={transcribeError ? "outline" : "default"}
              onClick={goToRetelling}
            >
              Qayta hikoyaga o‘tish <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
