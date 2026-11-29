import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { StoreProvider, useStore } from "../lib/store";
import { JudgesPanel } from "../components/eg/JudgesPanel";
import { ToastProvider } from "../components/eg/Toast";
import { registerOffline } from "../lib/pwa";
import { translate, type Lang } from "../lib/i18n";
import { FONTS_CSS } from "../lib/fonts";
import { SHARE_DESCRIPTION, SHARE_TITLE } from "../lib/seo";
import { Home, RotateCcw, SearchX, TriangleAlert } from "lucide-react";
import { Button } from "../components/eg/Button";

// These pages can render outside the store, so read the saved language directly.
// Starts as English to match the server render, then switches after hydration.
function useSavedT() {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    const l = localStorage.getItem("eg:lang");
    if (l === "ne" || l === "hi") setLang(l);
  }, []);
  return (key: string) => translate(lang, key);
}

function NotFoundComponent() {
  const t = useSavedT();
  const title = t("notFound.title");
  useEffect(() => {
    document.title = `${title} · ${t("app.name")}`;
  });
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-content text-center">
        <SearchX className="mx-auto size-16 text-trust" aria-hidden="true" />
        <h1 className="mt-4 text-h1 font-bold">{t("notFound.title")}</h1>
        <p className="mt-2 text-ink-secondary">{t("notFound.text")}</p>
        <div className="mt-6">
          <Button asChild variant="trust" icon={Home}>
            <Link to="/">{t("common.goHome")}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const t = useSavedT();
  const title = t("errorPage.title");
  useEffect(() => {
    document.title = `${title} · ${t("app.name")}`;
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-content text-center">
        <TriangleAlert className="mx-auto size-16 text-caution" aria-hidden="true" />
        <h1 className="mt-4 text-h1 font-bold">{t("errorPage.title")}</h1>
        <p className="mt-2 text-ink-secondary">{t("errorPage.text")}</p>
        <div className="mt-6 grid gap-3">
          <Button
            variant="trust"
            icon={RotateCcw}
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            {t("errorPage.retry")}
          </Button>
          <Button asChild variant="secondary" icon={Home}>
            <a href="/">{t("common.goHome")}</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "SafeCall — Family safety against AI voice-clone scams" },
      {
        name: "description",
        content:
          "SafeCall helps families check a scary call with a daily family word that AI voice clones cannot know.",
      },
      // Browser UI colour must be a literal; it matches the white header (--surface).
      { name: "theme-color", content: "#FFFFFF" },
      { name: "color-scheme", content: "light" },
      { property: "og:title", content: SHARE_TITLE },
      { property: "og:description", content: SHARE_DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/icon-192.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      // Google Fonts: Atkinson Hyperlegible Next + Fraunces (English), Mukta + Noto Serif Devanagari (Nepali, Hindi). See src/lib/fonts.ts.
      { rel: "preload", as: "style", href: FONTS_CSS },
      { rel: "stylesheet", href: FONTS_CSS },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const SET_LANG =
  'try{var l=localStorage.getItem("eg:lang");if(l==="ne"||l==="hi")document.documentElement.lang=l}catch(e){}';

function RootShell({ children }: { children: ReactNode }) {
  return (
    // lang is set before first paint (below) so Nepali/Hindi users get the Devanagari font stack
    // immediately; suppressHydrationWarning because the server always renders "en".
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Static constant, no user input. */}
        <script dangerouslySetInnerHTML={{ __html: SET_LANG }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function SkipLink() {
  const { t } = useStore();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-button focus:bg-surface focus:p-3 focus:font-semibold focus:text-trust focus:shadow-card"
    >
      {t("common.skip")}
    </a>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  useEffect(() => {
    void registerOffline();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <StoreProvider>
        <ToastProvider>
          <SkipLink />
          <Outlet />
          <JudgesPanel />
        </ToastProvider>
      </StoreProvider>
    </QueryClientProvider>
  );
}
