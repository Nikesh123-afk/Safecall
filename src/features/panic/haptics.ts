/** Short buzz on each decision tap in the safety check, where the phone supports it. */
export function buzz() {
  try {
    navigator.vibrate?.(30);
  } catch {
    /* not supported: no feedback needed */
  }
}
