import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, X } from "lucide-react";
import { useStore } from "@/features/family/store";

/**
 * Toasts: bottom-centre, above the bottom nav, shown for 4 seconds, dismissible, and announced
 * to screen readers through a polite live region that is always in the page.
 */
type Toast = { id: number; text: string };
const Ctx = createContext<(text: string) => void>(() => undefined);

export function useToast() {
  return useContext(Ctx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useStore();
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: Date.now(), text });
    timer.current = setTimeout(() => setToast(null), 4000);
  }, []);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+var(--safe-bottom))] z-40 flex justify-center px-5"
      >
        {toast && (
          <div
            key={toast.id}
            className="animate-eg-fade-in pointer-events-auto flex w-full max-w-content items-center gap-3 rounded-card bg-ink py-1 pr-1 pl-4 text-on-color shadow-card"
          >
            <CheckCircle2 className="shrink-0" aria-hidden="true" />
            <p className="min-w-0 flex-1 font-semibold">{toast.text}</p>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t("toast.dismiss")}
              className="pressable flex size-12 shrink-0 items-center justify-center rounded-button hover:bg-trust"
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
