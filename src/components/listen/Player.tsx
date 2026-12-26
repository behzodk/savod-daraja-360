import { Pause, Play, RotateCcw } from "lucide-react";
import { useRef, useState, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import { formatClock } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { Recording } from "@/lib/recorder";

/** Replay, at normal or three quarter speed. */
export function Player({
  recording,
  onPlay,
  onHeard,
  audioRef,
}: {
  recording: Recording;
  /** Anything else making sound should stop. */
  onPlay?: () => void;
  /** Played to the end, or this browser cannot play it. */
  onHeard?: () => void;
  /** For whoever has to stop this player. */
  audioRef?: RefObject<HTMLAudioElement | null>;
}) {
  const { lang } = useLang();
  const t = useT();
  const own = useRef<HTMLAudioElement>(null);
  const audio = audioRef ?? own;
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [slow, setSlow] = useState(false);

  const [failed, setFailed] = useState(false);

  function fail() {
    setFailed(true);
    onHeard?.();
  }

  function toggle(restart = false) {
    const element = audio.current!;
    if (playing && !restart) return element.pause();
    if (restart || element.ended) element.currentTime = 0;
    setFailed(false);
    onPlay?.();
    element.playbackRate = slow ? 0.75 : 1;
    void element.play().catch((error) => {
      setPlaying(false);
      if (error.name !== "AbortError") fail();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <audio
        ref={audio}
        src={recording.url}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onError={fail}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setAt(0);
          onHeard?.();
        }}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
      />
      <Button onClick={() => toggle()}>
        {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        {playing
          ? t("Pauza", "Pause")
          : at > 0
            ? t("Davom ettirish", "Resume")
            : t("Yozuvni eshitish", "Play recording")}
      </Button>
      <Button variant="secondary" onClick={() => toggle(true)}>
        <RotateCcw aria-hidden />
        {t("Boshidan", "Replay from start")}
      </Button>
      <Button
        variant="secondary"
        aria-pressed={slow}
        aria-label={t("Sekin eshitish, 0,75", "Slower, 0.75 speed")}
        className={slow ? "bg-ink-wash" : undefined}
        onClick={() => {
          if (audio.current) audio.current.playbackRate = slow ? 1 : 0.75;
          setSlow(!slow);
        }}
      >
        {lang === "uz" ? "0,75x" : "0.75x"}
      </Button>
      <span className="text-small tabular-nums">
        {formatClock(at)} / {formatClock(recording.seconds)}
      </span>
      {failed && (
        <p role="alert" className="text-small text-pen">
          {t("Yozuvni eshittirib bo‘lmadi.", "Could not play the recording.")}
        </p>
      )}
    </div>
  );
}
