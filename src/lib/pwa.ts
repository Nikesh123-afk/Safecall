import { cacheFontsForOffline } from "./fonts";

// Single registration point for the offline service worker. Never registers in dev,
// iframes or Lovable previews, and unregisters stale workers there.
function refused(): boolean {
  if (!import.meta.env.PROD) return true;
  if (window.self !== window.top) return true;
  const h = window.location.hostname.toLowerCase();
  const first = h.split(".")[0] ?? "";
  const lovableHost = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((d) =>
    h.endsWith(d),
  );
  if (lovableHost && /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first)) return true;
  if (lovableHost && /^project--[a-z0-9-]+-dev$/.test(first)) return true;
  if (h === "lovableproject.com" || h.endsWith(".lovableproject.com")) return true;
  if (h === "lovableproject-dev.com" || h.endsWith(".lovableproject-dev.com")) return true;
  if (h === "beta.lovable.dev" || h.endsWith(".beta.lovable.dev")) return true;
  if (
    new URLSearchParams(window.location.search).has("sw") &&
    new URLSearchParams(window.location.search).get("sw") === "off"
  )
    return true;
  return false;
}

const APP_PAGES = [
  "/",
  "/home",
  "/panic",
  "/safe-outcome",
  "/vault",
  "/family",
  "/learn",
  "/demo",
  "/about",
  "/onboarding",
  "/report",
];

async function unregisterApp() {
  const regs = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    regs
      .filter(
        (r) =>
          r.active?.scriptURL.endsWith("/sw.js") ||
          r.installing?.scriptURL.endsWith("/sw.js") ||
          r.waiting?.scriptURL.endsWith("/sw.js"),
      )
      .map((r) => r.unregister()),
  );
}

export async function registerOffline() {
  if (!("serviceWorker" in navigator)) return;
  try {
    if (refused()) {
      await unregisterApp();
      return;
    }
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    // Warm the page cache for every screen so the panic flow opens with zero network,
    // even for screens this visitor has not opened yet. Same cache the SW's NetworkFirst uses.
    try {
      const cache = await caches.open(`workbox-runtime-${reg.scope}`);
      const pages = Array.from(new Set([location.pathname, ...APP_PAGES]));
      await Promise.all(
        pages.map(async (p) => {
          if (await cache.match(p)) return;
          await cache.add(p).catch(() => undefined);
        }),
      );
    } catch {
      /* page cache is best effort */
    }
    await cacheFontsForOffline().catch(() => undefined);
  } catch (err) {
    console.warn("SafeCall offline mode unavailable", err);
  }
}
