"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const KEY = "hrcraft_analytics_consent";
const gaId = process.env.NEXT_PUBLIC_GA_ID;

function readConsent(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function loadAnalytics(id: string) {
  if (document.getElementById("ga-script")) return;
  const script = document.createElement("script");
  script.id = "ga-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(script);
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag("js", new Date());
  window.gtag("config", id);
}

/** Analytics load only after a yes. The bar never appears when no analytics ID is configured. */
export function ConsentAnalytics({ locale }: { locale: Locale }) {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!gaId) return;
    const consent = readConsent();
    if (consent === "yes") loadAnalytics(gaId);
    else if (consent === null) setAsk(true);
  }, []);

  if (!ask || !gaId) return null;

  function answer(value: "yes" | "no") {
    try {
      localStorage.setItem(KEY, value);
    } catch {}
    if (value === "yes" && gaId) loadAnalytics(gaId);
    setAsk(false);
  }

  const copy =
    locale === "bn"
      ? { text: "সাইটের উন্নতির জন্য আমরা Google Analytics ব্যবহার করতে চাই।", yes: "অনুমতি দিন", no: "না" }
      : { text: "We would like to use Google Analytics to improve this site.", yes: "Allow", no: "No thanks" };

  return (
    <div role="region" aria-label="Analytics consent" className="fixed inset-x-0 bottom-12 z-30 card p-4 shadow-lg md:bottom-4 md:inset-x-auto md:end-4 md:max-w-sm">
      <p className="text-sm">{copy.text}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => answer("yes")}>
          {copy.yes}
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => answer("no")}>
          {copy.no}
        </button>
      </div>
    </div>
  );
}
