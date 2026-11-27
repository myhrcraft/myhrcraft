"use client";

import { List, X } from "@phosphor-icons/react";
import Link from "next/link";
import { useRef } from "react";
import { AccountLink } from "@/components/account-link";
import type { Locale } from "@/lib/i18n";

/** Native <dialog> gives focus trapping, Esc to close and an inert background for free. */
export function MobileNav({ locale, links, menuLabel, closeLabel, signIn, dashboard, admin }: {
  locale: Locale;
  links: { href: string; label: string }[];
  menuLabel: string;
  closeLabel: string;
  signIn: string;
  dashboard: string;
  admin: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        aria-label={menuLabel}
        className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-sunken"
      >
        <List size={20} />
      </button>
      <dialog
        ref={ref}
        aria-label={menuLabel}
        onClick={(event) => {
          if (event.target === ref.current) close();
        }}
        className="m-0 h-dvh max-h-dvh w-[min(20rem,88vw)] max-w-none bg-surface p-0 text-ink"
      >
        <div className="flex h-full flex-col p-2">
          <button
            type="button"
            onClick={close}
            aria-label={closeLabel}
            className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-full hover:bg-sunken"
          >
            <X size={20} />
          </button>
          <nav aria-label={menuLabel} className="flex-1 overflow-y-auto">
            <ul>
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={`/${locale}${link.href}`} onClick={close} className="mx-2 block rounded-full px-4 py-2.5 text-[0.9375rem] font-medium hover:bg-sunken">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="border-t border-line p-4" onClick={close}>
            <AccountLink locale={locale} signIn={signIn} dashboard={dashboard} admin={admin} className="btn btn-secondary w-full" />
          </div>
        </div>
      </dialog>
    </>
  );
}
