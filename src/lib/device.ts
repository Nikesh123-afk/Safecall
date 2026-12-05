// The phone frame the app runs in on laptops and tablets (DeviceFrame, .device in styles.css).
export const DEVICE_ID = "app-device";
export const SCREEN_ID = "app-screen";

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
