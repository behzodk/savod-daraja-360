import { afterEach, describe, expect, it, vi } from "vitest";

import { AUDIO } from "./speech";
import { transcribeRecording, type SpeechClient } from "./speech.server";

afterEach(() => vi.restoreAllMocks());

const audio = (size = 2000, type = "audio/webm;codecs=opus") =>
  new Blob([new Uint8Array(size)], { type });

function form(blob: Blob | string = audio(), seconds: string | number = 30) {
  const data = new FormData();
  data.append("audio", blob);
  data.append("seconds", String(seconds));
  return data;
}

function client(
  claim: unknown = { allowed: true, reason: null, remaining: 39 },
  { sub = "teacher", error = null as unknown } = {},
) {
  const rpc = vi.fn(async () => ({ data: error ? null : claim, error }));
  const value: SpeechClient = {
    auth: { getClaims: async () => ({ data: sub ? { claims: { sub } } : null, error: null }) },
    rpc,
  };
  return { value, rpc };
}

const reply = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

async function code(
  data: FormData,
  { apiKey = "key" as string | undefined, speech = client(), fetcher = reply({ words: [] }) } = {},
) {
  const result = await transcribeRecording(data, { apiKey, client: speech.value, fetcher });
  return { code: result.ok ? "ok" : result.code, fetcher, rpc: speech.rpc };
}

describe("transcribeRecording", () => {
  it("needs a key and a configured account service", async () => {
    expect((await code(form(), { apiKey: "" })).code).toBe("not-configured");
    const none = await transcribeRecording(form(), { apiKey: "key", client: null });
    expect(none).toEqual({ ok: false, code: "not-configured" });
  });

  it("needs a signed-in teacher", async () => {
    const r = await code(form(), { speech: client(undefined, { sub: "" }) });
    expect(r.code).toBe("unauthenticated");
    expect(r.rpc).not.toHaveBeenCalled();
    expect(r.fetcher).not.toHaveBeenCalled();
  });

  it.each([
    [form("text"), "bad-audio"],
    [form(audio(100)), "bad-audio"],
    [form(audio(2000, "text/plain")), "bad-audio"],
    [form(audio(AUDIO.maxBytes + 1)), "too-large"],
    [form(audio(), 241), "too-long"],
    [form(audio(), 0), "too-long"],
    [form(audio(), "abc"), "too-long"],
  ])("refuses bad input before the quota", async (data, expected) => {
    const r = await code(data);
    expect(r.code).toBe(expected);
    expect(r.rpc).not.toHaveBeenCalled();
    expect(r.fetcher).not.toHaveBeenCalled();
  });

  it.each(["no-consent", "daily-limit", "service-limit"])("sends nothing on %s", async (reason) => {
    const r = await code(form(), { speech: client({ allowed: false, reason }) });
    expect(r.code).toBe(reason);
    expect(r.fetcher).not.toHaveBeenCalled();
  });

  it("fails closed when the limit cannot be checked", async () => {
    const r = await code(form(), { speech: client(null, { error: new Error("rpc") }) });
    expect(r.code).toBe("failed");
    expect(r.fetcher).not.toHaveBeenCalled();
  });

  it("returns words with times and confidence, and sends no text of the passage", async () => {
    const fetcher = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const body = init!.body as FormData;
      expect(body.get("model_id")).toBe("scribe_v2");
      expect(body.get("language_code")).toBe("uz");
      expect((body.get("file") as File).name).toBe("reading.mp4");
      expect([...body.keys()].filter((k) => /term|prompt|text|bias/.test(k))).toEqual([]);
      return new Response(
        JSON.stringify({
          words: [
            { type: "word", text: "Lola", start: 0.1, end: 0.5, logprob: -0.1 },
            { type: "spacing", text: " " },
            { type: "word", text: "[laughs]", start: 0.6, end: 0.9 },
            { type: "word", text: "bor", start: "1", logprob: null },
          ],
        }),
      );
    });
    const result = await transcribeRecording(form(audio(2000, "audio/mp4")), {
      apiKey: "key",
      client: client().value,
      fetcher,
    });
    expect(result).toEqual({
      ok: true,
      model: "scribe_v2",
      words: [
        { text: "Lola", start: 0.1, end: 0.5, confidence: Math.exp(-0.1) },
        { text: "bor", start: null, end: null, confidence: null },
      ],
      remaining: 39,
    });
  });

  it.each([
    ["scribe_v3", "scribe_v3"],
    ["scribe_v9", "scribe_v2"],
    ["", "scribe_v2"],
    [undefined, "scribe_v2"],
  ])("uses the configured model %s only when it is allowed", async (model, sent) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetcher = reply({ words: [{ type: "word", text: "Lola" }] });
    const result = await transcribeRecording(form(), {
      apiKey: "key",
      model,
      client: client().value,
      fetcher,
    });
    expect(result).toMatchObject({ ok: true, model: sent });
    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.body as FormData).get("model_id")).toBe(sent);
  });

  it("reports nothing heard, a refusal by the service and a timeout", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await code(form())).code).toBe("nothing-heard");
    expect((await code(form(), { fetcher: reply({ detail: "secret" }, 500) })).code).toBe("failed");
    const slow = vi.fn(async () => {
      throw new DOMException("too slow", "TimeoutError");
    });
    expect((await code(form(), { fetcher: slow })).code).toBe("timeout");
    expect(console.error).not.toHaveBeenCalledWith(expect.stringContaining("secret"));
  });
});
