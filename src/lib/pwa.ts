// Single registration point for the offline service worker. Never registers in dev or inside
// iframes, and unregisters stale workers there. Add ?sw=off to any URL to turn it off.
function refused(): boolean {
  if (!import.meta.env.PROD) return true;
  if (window.self !== window.top) return true;
  return new URLSearchParams(window.location.search).get("sw") === "off";
}

const APP_PAGES = [
  "/",
  "/home",
  "/panic",
  "/safe-outcome",
  "/vault",
  "/family",
  "/learn",
  "/more",
  "/demo",
  "/about",
  "/help",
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
      // Only real app pages: warming an unknown URL (a 404) logs a console error.
      const pages = APP_PAGES;
      await Promise.all(
        pages.map(async (p) => {
          if (await cache.match(p)) return;
          await cache.add(p).catch(() => undefined);
        }),
      );
    } catch {
      /* page cache is best effort */
    }
    // Old versions downloaded Google Fonts; the app now uses the phone's own fonts.
    await caches.delete("eg-fonts").catch(() => undefined);
  } catch (err) {
    console.warn("SafeCall offline mode unavailable", err);
  }
}
