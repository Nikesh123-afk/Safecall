// The iPhone the app runs in on laptops and tablets (DeviceFrame, .device in styles.css).
export const DEVICE_ID = "app-device";
export const SCREEN_ID = "app-screen";

/**
 * iPhone 18 Pro Max, in CSS pixels: a 440x956 screen (2868x1320 at 3x). The outer size adds the
 * black bezel, the titanium band and the side buttons. Keep in step with --device-* in
 * design-tokens.css.
 */
const OUTER_WIDTH = 440 + 2 * (13 + 5 + 4);
const OUTER_HEIGHT = 956 + 2 * (13 + 5);
/** Window margin around the phone, and the smallest scale before the page scrolls instead. */
const MARGIN = 24;
const MIN_SCALE = 0.5;

/**
 * Inline <head> script: scales the phone to fit the window (never above its real size), so the
 * whole iPhone is always on screen. It runs before the first paint, so the phone never jumps.
 * Static constant, no user input.
 */
export const FIT_DEVICE = `(function(){var d=document.documentElement;function f(){var s=Math.min(1,(innerHeight-${MARGIN})/${OUTER_HEIGHT},(innerWidth-${MARGIN})/${OUTER_WIDTH});d.style.setProperty("--device-scale",String(Math.max(${MIN_SCALE},s)))}f();addEventListener("resize",f)})()`;

/** Scrolls the app's screen to the top: the window on a phone, the phone frame on a laptop. */
export function scrollAppToTop() {
  const screen = document.getElementById(SCREEN_ID);
  if (screen) screen.scrollTop = 0;
  window.scrollTo({ top: 0 });
}

/** Where dialogs render, so on a laptop they open inside the phone, not over the whole page. */
export function deviceElement(): HTMLElement | undefined {
  if (typeof document === "undefined") return undefined;
  return document.getElementById(DEVICE_ID) ?? undefined;
}
