import type { Model } from "vosk-browser";
import type { HeardWord, TranscribeResult } from "./speech";

const rate = 16000;
let loading: Promise<Model> | undefined;

export function loadRecognizer() {
  loading ??= import("vosk-browser")
    .then(
      ({ Model }) =>
        new Promise<Model>((resolve, reject) => {
          const model = new Model(new URL("/vosk-uz-0.22.bin", location.origin).href, 0);
          const timer = setTimeout(fail, 120000);
          function fail() {
            clearTimeout(timer);
            model.terminate();
            reject(new Error("Uzbek model unavailable"));
          }
          model.on("error", fail);
          model.on("load", (message) => {
            clearTimeout(timer);
            if (message.event === "load" && message.result) resolve(model);
            else fail();
          });
        }),
    )
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}

/** Decode the actual recording locally. Each chunk gets one partial or complete
 * reply. Flush after the last reply so pauses cannot truncate the transcript. */
export async function recognize(blob: Blob): Promise<TranscribeResult> {
  const context = new OfflineAudioContext(1, 1, rate);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  const samples = audio.getChannelData(0);
  const model = await loadRecognizer();
  const reader = new model.KaldiRecognizer(rate);
  const words: HeardWord[] = [];
  let offset = 0;
  let flushing = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<TranscribeResult>((resolve, reject) => {
      timer = setTimeout(() => resolve({ ok: false, code: "timeout" }), 120000);
      function next() {
        if (flushing) {
          resolve({ ok: true, model: "vosk-uz-0.22", words, remaining: 0 });
        } else if (offset >= samples.length) {
          flushing = true;
          reader.retrieveFinalResult();
        } else {
          reader.acceptWaveformFloat(samples.subarray(offset, offset + rate), rate);
          offset += rate;
        }
      }
      reader.setWords(true);
      reader.on("error", reject);
      reader.on("partialresult", next);
      reader.on("result", (message) => {
        if (message.event !== "result") return;
        for (const item of message.result.result ?? []) {
          words.push({ text: item.word, start: item.start, end: item.end, confidence: item.conf });
        }
        next();
      });
      next();
    });
  } finally {
    clearTimeout(timer);
    reader.remove();
  }
}
