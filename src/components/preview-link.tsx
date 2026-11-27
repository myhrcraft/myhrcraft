"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

/** Signs in with a demo account, then opens the page, so signed-in pages are one click away in UI preview. */
export function PreviewLink({ href, email, password, children }: { href: string; email: string; password: string; children: ReactNode }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function open(event: MouseEvent) {
    event.preventDefault();
    setState("busy");
    const session = await authClient.getSession();
    if (session.data?.user.email !== email) {
      if (session.data) await authClient.signOut();
      const result = await authClient.signIn.email({ email, password });
      if (result.error) {
        setState("failed");
        return;
      }
    }
    window.location.href = href;
  }

  return (
    <a href={href} onClick={open} className="link">
      {children}
      {state === "busy" && " ..."}
      {state === "failed" && " (sign-in failed, wait 10 seconds and try again)"}
    </a>
  );
}
