import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AudioWaveform } from "./AudioWaveform";
import { Notice } from "./Notice";

type Status = "idle" | "recording" | "paused" | "stopped";

const statusLabel: Record<Status, string> = {
  idle: "Tayyor",
  recording: "Tinglanmoqda",
  paused: "Pauza",
  stopped: "Yozuv tugallandi",
};

interface Props {
  onComplete: (blob: Blob) => void;
  maxSeconds?: number;
}

export function AudioRecorder({ onComplete, maxSeconds }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickRef = useRef<number | null>(null);

  const startMeter = (stream: MediaStream) => {
    const Ctx =
      (
        window as unknown as {
          AudioContext: typeof AudioContext;
          webkitAudioContext: typeof AudioContext;
        }
      ).AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    audioCtxRef.current = ctx;
    analyserRef.current = analyser;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const lvl = Math.min(1, rms * 2.4);
      setLevel(lvl);
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  };

  const cleanup = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (tickRef.current) window.clearInterval(tickRef.current);
    audioCtxRef.current?.close().catch(() => {});
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current = null;
    analyserRef.current = null;
    streamRef.current = null;
    rafRef.current = null;
    tickRef.current = null;
  };

  const startClock = () => {
    tickRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
  };

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      startMeter(stream);

      const mr = new MediaRecorder(stream);
      mediaRef.current = mr;
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        onComplete(blob);
      };
      mr.start(100);
      setStatus("recording");
      setSeconds(0);
      startClock();
    } catch (err) {
      console.error(err);
      setError(
        "Mikrofondan foydalanishga ruxsat berilmadi. Brauzer sozlamalaridan mikrofon ruxsatini yoqing.",
      );
    }
  };

  const pause = () => {
    mediaRef.current?.pause();
    if (tickRef.current) window.clearInterval(tickRef.current);
    setStatus("paused");
  };

  const resume = () => {
    mediaRef.current?.resume();
    startClock();
    setStatus("recording");
  };

  const stop = () => {
    if (mediaRef.current && mediaRef.current.state !== "inactive") {
      mediaRef.current.stop();
    }
    cleanup();
    setStatus("stopped");
  };

  useEffect(() => {
    if (maxSeconds && seconds >= maxSeconds && status === "recording") stop();
  });

  useEffect(
    () => () => {
      // Leaving mid-recording discards it: without this the browser would still deliver the audio.
      if (mediaRef.current) mediaRef.current.onstop = null;
      cleanup();
    },
    [],
  );

  const clock = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  return (
    <div className="flex flex-col items-center gap-5 rounded-lg border bg-card p-6 sm:p-8">
      {error && <Notice tone="help">{error}</Notice>}

      <p role="status" className="flex items-center gap-2 text-sm font-medium">
        {status === "recording" && (
          <span className="size-2.5 rounded-full bg-help motion-safe:animate-pulse" aria-hidden />
        )}
        {statusLabel[status]}
      </p>

      <div className="text-5xl font-bold tabular-nums">
        {clock(seconds)}
        {maxSeconds && (
          <span className="ml-2 text-lg font-normal text-muted-foreground">
            / {clock(maxSeconds)}
          </span>
        )}
      </div>

      <AudioWaveform level={level} active={status === "recording"} />

      <div className="flex flex-wrap items-center justify-center gap-3">
        {(status === "idle" || status === "stopped") && (
          <Button size="lg" onClick={() => void start()}>
            <Mic aria-hidden /> {status === "idle" ? "Boshlash" : "Qayta yozish"}
          </Button>
        )}
        {status === "recording" && (
          <Button size="lg" variant="outline" onClick={pause}>
            <Pause aria-hidden /> Pauza
          </Button>
        )}
        {status === "paused" && (
          <Button size="lg" variant="outline" onClick={resume}>
            <Play aria-hidden /> Davom ettirish
          </Button>
        )}
        {(status === "recording" || status === "paused") && (
          <Button size="lg" onClick={stop}>
            <Square aria-hidden /> Tugatish
          </Button>
        )}
      </div>
    </div>
  );
}
