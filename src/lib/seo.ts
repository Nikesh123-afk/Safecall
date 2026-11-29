// Social-sharing card. The server rewrites these relative image paths to absolute URLs on
// every page (src/server.ts), because WhatsApp, Facebook and X ignore relative og:image paths.
export const SHARE_IMAGE = "/og-image.png";
export const SHARE_TITLE = "SafeCall — Defeating AI voice-clone scams";
export const SHARE_DESCRIPTION = "Your family's voice is no longer proof. Protect them.";
const SHARE_ALT = "A white SafeCall shield on a red background: Defeating AI voice-clone scams.";

/**
 * Page <title>, description and the full OpenGraph + Twitter card. Every page carries the shield
 * image. Pages people share (landing, /demo) pass `share: true` to use the campaign title and
 * description; other pages describe themselves.
 */
export function pageHead(title: string, description: string, opts: { share?: boolean } = {}) {
  const full = title === "SafeCall" ? title : `${title} · SafeCall`;
  const ogTitle = opts.share ? SHARE_TITLE : full;
  const ogDescription = opts.share ? SHARE_DESCRIPTION : description;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "SafeCall" },
      { property: "og:title", content: ogTitle },
      { property: "og:description", content: ogDescription },
      { property: "og:image", content: SHARE_IMAGE },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: SHARE_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: ogTitle },
      { name: "twitter:description", content: ogDescription },
      { name: "twitter:image", content: SHARE_IMAGE },
      { name: "twitter:image:alt", content: SHARE_ALT },
    ],
  };
}
