import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { SHARE_IMAGE } from "./lib/seo";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Strict CSP: no third-party scripts, trackers or analytics can load. 'unsafe-inline' for scripts
// is required by TanStack Start's inline hydration payload; there is still no eval.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  // Supabase: the encrypted family sync (REST + realtime websocket).
  "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com https://*.supabase.co wss://*.supabase.co",
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

/**
 * HTTPS-only rules, sent only when the page really came over HTTPS (every real deployment).
 * On plain http, e.g. testing on a phone at http://192.168.x.x:3000, upgrade-insecure-requests
 * would make the browser fetch every script over https and the app would never load.
 */
function isHttps(request: Request): boolean {
  return (
    new URL(request.url).protocol === "https:" ||
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https"
  );
}

// Local testing (vite preview / node server on localhost) runs without the CSP, so dev tools work.
function isPreviewHost(host: string): boolean {
  const h = host.toLowerCase().split(":")[0] ?? "";
  return h === "localhost" || h === "127.0.0.1";
}

function withSecurityHeaders(request: Request, response: Response): Response {
  if (!import.meta.env.PROD) return response;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const headers = new Headers(response.headers);
  const https = isHttps(request);
  if (!isPreviewHost(new URL(request.url).host))
    headers.set("Content-Security-Policy", https ? `${CSP}; upgrade-insecure-requests` : CSP);
  if (https) headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), interest-cohort=()",
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Social apps (WhatsApp, Facebook, X, LinkedIn) need an absolute og:image URL. Pages declare
 * "/og-image.png"; rewrite it to this site's own origin, so the card works on any domain
 * (a preview deploy, the main URL or a custom domain) without hard-coding one.
 */
async function withAbsoluteShareImage(request: Request, response: Response): Promise<Response> {
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const html = await response.text();
  const origin = new URL(request.url).origin;
  const out = html.replaceAll(`content="${SHARE_IMAGE}"`, `content="${origin}${SHARE_IMAGE}"`);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(out, { status: response.status, statusText: response.statusText, headers });
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const page = await withAbsoluteShareImage(
        request,
        await normalizeCatastrophicSsrResponse(response),
      );
      return withSecurityHeaders(request, page);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
