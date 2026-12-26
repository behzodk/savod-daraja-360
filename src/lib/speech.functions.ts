import { createServerFn } from "@tanstack/react-start";

import { supabaseConfig } from "./env";
import { transcribeRecording } from "./speech.server";
import { createRequestClient } from "./supabase/request.server";

/** Whether this installation can check recordings at all. Says nothing about the key itself. */
export const speechAvailable = createServerFn({ method: "GET" }).handler(async () => ({
  available: Boolean(process.env.ELEVENLABS_API_KEY && supabaseConfig),
}));

/** FormData with `audio` and `seconds`. Everything else is checked in the handler. */
export const transcribe = createServerFn({ method: "POST" })
  .validator((data: unknown) => {
    if (!(data instanceof FormData)) throw new Error("Expected FormData");
    return data;
  })
  .handler(({ data }) =>
    transcribeRecording(data, {
      apiKey: process.env.ELEVENLABS_API_KEY,
      client: createRequestClient(),
      model: process.env.SPEECH_MODEL,
    }),
  );
