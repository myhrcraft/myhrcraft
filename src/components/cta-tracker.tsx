"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";

/** Records every click on a [data-cta] element, so the team can see which calls to action work. */
export function CtaTracker({ locale }: { locale: Locale }) {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = (event.target as Element).closest<HTMLElement>("[data-cta]");
      if (!target?.dataset.cta) return;
      const body = JSON.stringify({ cta: target.dataset.cta, path: location.pathname, locale });
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
      window.gtag?.("event", "cta_click", { cta: target.dataset.cta });
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [locale]);
  return null;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}
