import { useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { DEVICE_ID, SCREEN_ID, scrollAppToTop } from "@/lib/device";

/**
 * The phone the app runs in on laptops, desktops and tablets (640px and wider); the styles are
 * .device-stage / .device / .device-screen in styles.css. On a phone these are plain boxes and
 * the page scrolls as usual. Every screen, dialog and toast renders inside it.
 */
export function DeviceFrame({ children }: { children: ReactNode }) {
  // On a laptop the phone's screen is the scroller, so a new page must start at its top.
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => scrollAppToTop(), [pathname]);

  return (
    <div className="device-stage">
      <div id={DEVICE_ID} className="device">
        <div id={SCREEN_ID} className="device-screen">
          {children}
        </div>
      </div>
    </div>
  );
}
