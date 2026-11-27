"use client";

import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import type { Locale } from "@/lib/i18n";

export function SignOutButton({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className="shell-link cursor-pointer"
      onClick={async () => {
        await authClient.signOut();
        router.replace(`/${locale}`);
        router.refresh();
      }}
    >
      {label}
    </button>
  );
}
