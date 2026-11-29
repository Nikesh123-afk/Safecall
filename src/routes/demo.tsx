import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { LogoMark } from "@/components/eg/Logo";
import { useStore } from "@/lib/store";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/demo")({
  head: () =>
    pageHead(
      "Instant demo",
      "Try SafeCall in 10 seconds with the Sharma family: a scam call check from start to finish.",
      { share: true },
    ),
  component: Demo,
});

/**
 * Judges land here: seed the Sharma family into localStorage straight away and go to /home.
 * Visiting /demo again always resets the demo to a fresh state (check-ins 1h and 3h ago).
 */
function Demo() {
  const { t, startDemo, ready } = useStore();
  const navigate = useNavigate();
  const started = useRef(false);

  useEffect(() => {
    // Wait for the store to finish loading so it can't overwrite the freshly seeded demo.
    if (!ready || started.current) return;
    started.current = true;
    startDemo();
    void navigate({ to: "/home", replace: true });
  }, [ready, startDemo, navigate]);

  return (
    <main
      id="main"
      className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <LogoMark className="animate-eg-pop h-24 w-24" />
      <p role="status" className="text-xl font-bold">
        {t("demo.starting")}
      </p>
    </main>
  );
}
