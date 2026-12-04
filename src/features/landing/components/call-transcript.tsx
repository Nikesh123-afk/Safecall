import { useEffect, useState } from "react";
import {
  BatteryFull,
  Captions,
  Grid3x3,
  MicOff,
  Pause,
  PhoneOff,
  Plus,
  Signal,
  Video,
  Volume2,
  Wifi,
} from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { useStore } from "@/features/family/store";

/** The call timer: starts at 0:47 (the scam is already under way) and counts like a real call. */
function useCallTimer(start = 47) {
  const [sec, setSec] = useState(start);
  useEffect(() => {
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** The in-call buttons, in the usual 3 × 2 grid. Decorative: none of them does anything. */
const CALL_BUTTONS = [
  { Icon: MicOff, key: "mute" },
  { Icon: Grid3x3, key: "keypad" },
  { Icon: Volume2, key: "speaker" },
  { Icon: Plus, key: "add" },
  { Icon: Pause, key: "hold" },
  { Icon: Video, key: "video" },
] as const;

/**
 * The scam call as Linda sees it: a generic Android phone in the middle of a call. From top to
 * bottom: status bar and punch-hole camera, SafeCall's verdict dropping in as a notification,
 * the caller (the name the spoofed number shows), live captions of the cloned voice (red) and
 * Linda's one question (blue), the call buttons, and the red hang-up button.
 *
 * Only the words are real content for screen readers, in story order: the captions, then the
 * verdict. The notification is drawn first (CSS `order`) but read last. The phone around them
 * is decorative.
 */
export function CallTranscript() {
  const { t } = useStore();
  const timer = useCallTimer();
  return (
    <figure className="mx-auto w-full max-w-[18.5rem]">
      {/* The phone body: a thin black bezel, with power and volume keys on the right edge. */}
      <div className="relative rounded-phone bg-phone-bezel p-1.5 shadow-card">
        <span
          aria-hidden="true"
          className="absolute top-24 -right-1 h-12 w-1 rounded-r-sm bg-phone-bezel"
        />
        <span
          aria-hidden="true"
          className="absolute top-40 -right-1 h-8 w-1 rounded-r-sm bg-phone-bezel"
        />

        <div className="call-screen flex flex-col overflow-hidden rounded-[1.875rem] px-3 pt-1.5 pb-2 text-on-color antialiased">
          {/* Status bar: clock, punch-hole camera, signal / Wi-Fi / battery. */}
          <div
            aria-hidden="true"
            className="relative order-first flex h-6 items-center justify-between px-2 text-phone font-semibold"
          >
            <span>7:42</span>
            <span className="absolute top-1/2 left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-chip bg-phone-bezel ring-2 ring-on-color/10" />
            <span className="flex items-center gap-1">
              <Signal className="size-3.5" />
              <Wifi className="size-3.5" />
              <BatteryFull className="size-4" />
            </span>
          </div>

          {/* Caller: the name his phone number shows, which the scammer has spoofed. */}
          <div className="mt-3 flex flex-col items-center text-center">
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-chip bg-trust text-h2 font-bold"
            >
              J
            </span>
            <p className="mt-1.5 text-body font-normal">
              Jake <span className="text-on-color/70">· {t("roles.grandson")}</span>
            </p>
            {/* A number from the range set aside for films and TV: it can never ring anyone. */}
            <p aria-hidden="true" className="text-phone text-on-color/70">
              +44 7700 900000
            </p>
            <p aria-hidden="true" className="mt-1 font-mono text-phone text-on-color/70">
              {timer}
            </p>
          </div>

          {/* Live captions: what was said on the call. */}
          <div className="mt-3 rounded-card bg-on-color/10 p-2.5 text-phone">
            <p className="flex items-center gap-2 font-semibold text-on-color/70">
              <Captions className="size-3.5 shrink-0" aria-hidden="true" />
              {t("landing.callCaptions")}
            </p>
            <ol className="mt-2 space-y-1.5">
              <li className="mr-6 rounded-card rounded-tl-none bg-danger px-2.5 py-1.5">
                {t("landing.callLine1")}
              </li>
              <li className="ml-6 rounded-card rounded-tr-none bg-trust px-2.5 py-1.5">
                <span className="font-semibold text-on-color/80">Linda: </span>
                {t("landing.callAsk")}
              </li>
              <li className="mr-6 rounded-card rounded-tl-none bg-danger px-2.5 py-1.5">
                {t("landing.callLine3")}
              </li>
            </ol>
          </div>

          {/* SafeCall's verdict: a notification just under the status bar, sliding down. */}
          <div
            role="note"
            className="animate-eg-notify-in -order-1 mt-1.5 flex items-start gap-2.5 rounded-card bg-surface p-2.5 text-phone text-ink shadow-card"
          >
            <LogoMark className="size-7 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-2 text-ink-secondary">
                <span className="font-semibold">SafeCall</span>
                <span>{t("time.justNow")}</span>
              </p>
              <p className="font-bold text-danger">{t("panic.scam")}</p>
              <p>{t("landing.callNotif")}</p>
            </div>
          </div>

          {/* Call buttons, then the red hang-up button. */}
          <ul aria-hidden="true" className="mt-4 grid grid-cols-3 gap-x-2 gap-y-2.5 text-center">
            {CALL_BUTTONS.map(({ Icon, key }) => (
              <li key={key} className="flex flex-col items-center gap-1">
                <span className="flex size-10 items-center justify-center rounded-chip bg-on-color/15">
                  <Icon className="size-5" />
                </span>
                <span className="text-phone text-on-color/80">{t(`landing.callBtn.${key}`)}</span>
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="mt-3 flex justify-center">
            <span className="flex size-12 items-center justify-center rounded-chip bg-danger">
              <PhoneOff className="size-6" />
            </span>
          </div>

          {/* Gesture bar at the very bottom of the screen. */}
          <span aria-hidden="true" className="mx-auto mt-3 h-1 w-24 rounded-chip bg-on-color/60" />
        </div>
      </div>
      <figcaption className="mt-3 text-center text-small text-ink-secondary">
        {t("landing.callCaption")}
      </figcaption>
    </figure>
  );
}
