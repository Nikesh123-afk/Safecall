// Body: Atkinson Hyperlegible Next (English) and Mukta (Nepali, Hindi). Headings: Fraunces
// (English) and Noto Serif Devanagari (Nepali, Hindi). Switched via :lang() in design-tokens.css.
// Only the weights the design uses (400 body, 600 labels, 700 headings); font-display: swap.
export const FONTS_CSS =
  "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;600;700&family=Mukta:wght@400;600;700&family=Fraunces:opsz,wght@9..144,700&family=Noto+Serif+Devanagari:wght@700&display=swap";

/** Same cache name the service worker's StaleWhileRevalidate font route reads from. */
const FONT_CACHE = "eg-fonts";

/**
 * Save the font stylesheet plus its Devanagari and Latin font files on the phone, so Nepali and
 * Hindi still render in Mukta offline, even if this visitor has only used English.
 * Best effort: on failure the stack falls back to the phone's own Devanagari font.
 */
export async function cacheFontsForOffline(): Promise<void> {
  if (!("caches" in window)) return;
  const cache = await caches.open(FONT_CACHE);
  let css: string;
  const hit = await cache.match(FONTS_CSS);
  if (hit && hit.type !== "opaque") {
    css = await hit.clone().text();
  } else {
    const res = await fetch(FONTS_CSS, { mode: "cors", credentials: "omit" });
    if (!res.ok) return;
    await cache.put(FONTS_CSS, res.clone());
    css = await res.text();
  }
  // Google labels each @font-face block with its subset, e.g. "/* devanagari */".
  const urls = new Set<string>();
  for (const block of css.split("/*").slice(1)) {
    const subset = block.slice(0, block.indexOf("*/")).trim();
    if (subset !== "devanagari" && subset !== "latin") continue;
    for (const m of block.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g))
      urls.add(m[1]!);
  }
  await Promise.all(
    [...urls].map(async (u) => {
      if (await cache.match(u)) return;
      const r = await fetch(u, { mode: "cors", credentials: "omit" }).catch(() => null);
      if (r?.ok) await cache.put(u, r);
    }),
  );
}
