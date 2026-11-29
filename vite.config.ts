// SafeCall build config: TanStack Start (React SSR) + Tailwind + Nitro server + offline PWA.
//
// Nitro picks the hosting target by itself: on Vercel, Netlify or Cloudflare it builds for that
// host; anywhere else it builds a plain Node server in .output/ (run: node .output/server/index.mjs).
// Force a target with NITRO_PRESET, e.g. NITRO_PRESET=vercel.
//
// Never set ssr.external or resolve.external, and never add compression plugins: hosts already
// compress responses, and compressing twice garbles pages.
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { PluginOption } from "vite";

/**
 * Folder the host serves static files from. The service worker (sw.js) must be written there,
 * next to the app's JS/CSS, or offline mode silently breaks.
 */
function staticOutputDir(): string {
  const preset = (process.env["NITRO_PRESET"] ?? process.env["SERVER_PRESET"] ?? "").toLowerCase();
  if (process.env["VERCEL"] || preset.startsWith("vercel")) return ".vercel/output/static";
  if (process.env["NETLIFY"] || preset.startsWith("netlify")) return "dist";
  return ".output/public";
}

/**
 * Files in public/ (icons, manifest, share image) for the offline cache, each with a content
 * hash so phones fetch a new copy when one changes. Listed by hand because Nitro copies public/
 * after the browser build, when the service worker has already been written.
 */
function publicFilesForOffline() {
  const dir = fileURLToPath(new URL("./public", import.meta.url));
  return readdirSync(dir)
    .filter((f) => /.(svg|png|ico|webmanifest)$/.test(f))
    .map((f) => ({
      url: f,
      revision: createHash("md5")
        .update(readFileSync(`${dir}/${f}`))
        .digest("hex"),
    }));
}

/**
 * Generate sw.js once, during the browser build only. If it also ran in the later server
 * builds, it would rewrite sw.js after Nitro had recorded the file's size, and a Node server
 * would then send a cut-off, broken service worker.
 */
function browserBuildOnly(plugins: PluginOption[]): PluginOption[] {
  return plugins
    .flat()
    .map((pl) =>
      pl && typeof pl === "object" && "name" in pl
        ? { ...pl, applyToEnvironment: (env: { name: string }) => env.name === "client" }
        : pl,
    );
}

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Use src/server.ts (security headers, absolute share-image URLs, safe error pages).
      server: { entry: "server" },
      // Server-only code must never end up in the browser bundle.
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    nitro(),
    viteReact(),
    ...browserBuildOnly(
      VitePWA({
        strategies: "generateSW",
        registerType: "autoUpdate",
        injectRegister: null,
        manifest: false,
        outDir: staticOutputDir(),
        devOptions: { enabled: false },
        workbox: {
          navigateFallback: null,
          globPatterns: ["**/*.{js,css,svg,png,ico,webmanifest}"],
          additionalManifestEntries: publicFilesForOffline(),
          runtimeCaching: [
            {
              urlPattern: ({ request }) => request.mode === "navigate",
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 3 },
            },
            {
              urlPattern: ({ url }) =>
                url.origin === "https://fonts.googleapis.com" ||
                url.origin === "https://fonts.gstatic.com",
              handler: "StaleWhileRevalidate",
              options: { cacheName: "eg-fonts" },
            },
          ],
        },
      }),
    ),
  ],
});
