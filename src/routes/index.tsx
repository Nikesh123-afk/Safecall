import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { LogoMark } from "@/components/ui/logo";
import { useStore } from "@/features/family/store";
import { usePageTitle } from "@/hooks/use-page-title";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "SafeCall",
      "Is it really your family calling? Check a scary call in under a minute with a daily family word, whether it's a cloned voice, a hacked WhatsApp or a fake embassy call.",
      { share: true },
    ),
  component: Start,
});

/**
 * The link everyone opens. There is no separate welcome page: it goes straight into the app
 * (Home). A phone without a family of its own gets the sample family, so judges and new
 * visitors see the real app at once; "Set up my own family" is in the Family tab.
 */
function Start() {
  const { t, ready, data, startDemo } = useStore();
  const navigate = useNavigate();
  const started = useRef(false);
  usePageTitle(t("app.name"));

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    if (!data.circle) startDemo();
    void navigate({ to: "/home", replace: true });
  }, [ready, data.circle, startDemo, navigate]);

  return (
    <main id="main" className="flex min-h-app items-center justify-center bg-canvas">
      <LogoMark className="animate-eg-pop size-24" />
      <p role="status" className="sr-only">
        {t("common.loading")}
      </p>
    </main>
  );
}
