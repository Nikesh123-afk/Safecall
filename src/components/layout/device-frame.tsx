import { useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { DEVICE_ID, SCREEN_ID, scrollAppToTop } from "@/lib/device";

/** The iPhone's status bar: time on the left of the Dynamic Island, signal, Wi-Fi, battery. */
function StatusBar() {
  return (
    <div className="device-status device-hw" aria-hidden="true">
      <span className="device-time">9:41</span>
      <span />
      <span className="device-icons">
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 .8C5.1.8 2.5 1.9.6 3.8L2 5.2C3.5 3.6 5.6 2.8 8 2.8s4.5.8 6 2.4l1.4-1.4C13.5 1.9 10.9.8 8 .8z" />
          <path d="M8 4.6c-1.8 0-3.4.7-4.6 1.9l1.4 1.4C5.6 7.1 6.8 6.6 8 6.6s2.4.5 3.2 1.3l1.4-1.4C11.4 5.3 9.8 4.6 8 4.6z" />
          <path d="M8 8.4c-.8 0-1.5.3-2 .8l2 2 2-2c-.5-.5-1.2-.8-2-.8z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="currentColor">
          <rect
            x=".5"
            y=".5"
            width="23"
            height="12"
            rx="3.5"
            fill="none"
            stroke="currentColor"
            opacity=".4"
          />
          <rect x="2" y="2" width="17" height="9" rx="2" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" opacity=".4" />
        </svg>
      </span>
    </div>
  );
}

/**
 * The iPhone 18 Pro Max the app runs in on laptops, desktops and tablets (640px and wider): a
 * 440x956 screen with the Dynamic Island, status bar and home indicator, in a titanium frame
 * with its side buttons, scaled to fit the window (FIT_DEVICE). The styles are .device-* in
 * styles.css. On a phone none of this shows: the wrappers are plain boxes, the iPhone parts are
 * hidden, and the page scrolls as usual. Every screen, dialog and toast renders inside it.
 */
export function DeviceFrame({ children }: { children: ReactNode }) {
  // On a laptop the phone's screen is the scroller, so a new page must start at its top.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => scrollAppToTop(), [pathname]);

  return (
    <div className="device-stage">
      <div className="device">
        {/* Side buttons: Action, volume up and down (left); side button, Camera Control (right). */}
        <span aria-hidden="true" className="device-hw device-btn device-btn-action" />
        <span aria-hidden="true" className="device-hw device-btn device-btn-up" />
        <span aria-hidden="true" className="device-hw device-btn device-btn-down" />
        <span aria-hidden="true" className="device-hw device-btn device-btn-side" />
        <span aria-hidden="true" className="device-hw device-btn device-btn-camera" />
        <div id={DEVICE_ID} className="device-display">
          <StatusBar />
          <span aria-hidden="true" className="device-hw device-island" />
          <div id={SCREEN_ID} className="device-screen">
            {children}
          </div>
          <span aria-hidden="true" className="device-hw device-home" />
        </div>
      </div>
    </div>
  );
}
