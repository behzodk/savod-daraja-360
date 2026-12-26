import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";

import { supabaseConfig } from "./lib/env";
import { renderErrorPage } from "./lib/error-page";
import { pickLang } from "./lib/lang";

// This file is part of the browser bundle too: no `@tanstack/react-start/server` import here.

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Declaring a start instance switches off the framework's default CSRF check.
const csrfMiddleware = createCsrfMiddleware({ filter: (c) => c.handlerType === "serverFn" });

/** The public demo lived at these addresses, so `/demo` is their equivalent. */
const OLD_URLS = /^\/(dashboard|students|assessment)(\/|$)/;

/** A 4 MB recording plus its form fields. */
const MAX_POST_BYTES = 4_300_000;

function contentSecurityPolicy(nonce: string) {
  const supabase = supabaseConfig ? ` ${new URL(supabaseConfig.url).origin}` : "";
  return [
    "default-src 'self'",
    "worker-src 'self' blob:",
    `script-src 'self' 'wasm-unsafe-eval' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self'${supabase}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const pageMiddleware = createMiddleware().server(async ({ request, handlerType, next }) => {
  const url = new URL(request.url);
  if (OLD_URLS.test(url.pathname)) {
    return new Response(null, { status: 308, headers: { Location: `/demo${url.search}` } });
  }

  // Refused before the body is buffered.
  if (handlerType === "serverFn" && request.method === "POST") {
    const length = request.headers.get("content-length");
    if (length === null || !(Number(length) <= MAX_POST_BYTES)) {
      return new Response("Payload Too Large", { status: 413 });
    }
  }

  const { lang, fromQuery } = pickLang(url.searchParams.get("lang"), request.headers.get("cookie"));
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
  const result = await next({ context: { lang, nonce } });

  const { headers } = result.response;
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");
  headers.set("Strict-Transport-Security", "max-age=31536000");
  headers.set("X-Frame-Options", "DENY");
  if (headers.get("content-type")?.includes("text/html") && !headers.has("Cache-Control")) {
    headers.set("Cache-Control", "private, no-cache");
  }
  // Vite's development scripts carry no nonce.
  if (import.meta.env.PROD) headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
  if (fromQuery) {
    headers.append("Set-Cookie", `lang=${fromQuery}; Path=/; Max-Age=31536000; SameSite=Lax`);
  }
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware, pageMiddleware],
}));
