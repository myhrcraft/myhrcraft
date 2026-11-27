import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { PHOTOS, type Photo } from "@/lib/photos";

export interface Crumb {
  label: string;
  href?: string;
}

function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
      <ol className="flex flex-wrap gap-x-2">
        {items.map((item) => (
          <li key={item.label} className="flex gap-x-2 after:text-muted after:content-['/'] last:after:content-none">
            {item.href ? <Link href={item.href} className="link">{item.label}</Link> : <span>{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** A photo filling its positioned parent. Decorative, so the alt is empty. Only the page's main image gets `lead`. */
export function PhotoFill({ photo, sizes, lead = false, className = "" }: { photo: Photo; sizes: string; lead?: boolean; className?: string }) {
  return (
    <Image
      src={photo.src}
      alt=""
      fill
      sizes={sizes}
      placeholder="blur"
      preload={lead}
      fetchPriority={lead ? "high" : undefined}
      style={photo.focus ? { objectPosition: photo.focus } : undefined}
      className={`object-cover ${className}`}
    />
  );
}

function PhotoCredit({ photo }: { photo: Photo }) {
  if (!photo.credit) return null;
  return (
    <a href={photo.credit.href} rel="noopener" className="absolute bottom-3 end-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[0.6875rem] text-white hover:underline">
      {photo.credit.label}
    </a>
  );
}

/** Opening band for inner pages: gray by default, dark for flagship pages, or a darkened photo of Dhaka. */
export function PageHero({ title, sub, crumbs, actions, aside, tone = "gray", photo }: {
  title: ReactNode;
  sub?: ReactNode;
  crumbs?: Crumb[];
  actions?: ReactNode;
  aside?: ReactNode;
  tone?: "gray" | "dark";
  photo?: Photo;
}) {
  return (
    <section className={photo ? "theme-dark relative isolate overflow-hidden" : tone === "dark" ? "theme-dark" : "bg-sunken"}>
      {photo && (
        <>
          <PhotoFill photo={photo} sizes="100vw" lead className="-z-20" />
          <div aria-hidden className="photo-scrim absolute inset-0 -z-10" />
          <PhotoCredit photo={photo} />
        </>
      )}
      <div className={`wrap grid gap-x-8 gap-y-8 lg:grid-cols-16 ${photo ? "py-14 md:py-24" : "py-10 md:py-16"}`}>
        <div className={aside ? "min-w-0 lg:col-span-8" : "min-w-0 lg:col-span-12"}>
          {crumbs && <Crumbs items={crumbs} />}
          <h1 className="display">{title}</h1>
          {sub && <div className="lede mt-5">{sub}</div>}
          {actions && <div className="mt-8">{actions}</div>}
        </div>
        {aside && <div className="min-w-0 lg:col-span-8">{aside}</div>}
      </div>
    </section>
  );
}

/** Editorial opening: a large headline on the left, the visual in a rounded frame on the right. Fits one screen. */
export function HeroSplit({ title, sub, actions, visual, caption }: {
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  visual: ReactNode;
  caption?: ReactNode;
}) {
  return (
    <section>
      <div className="wrap grid items-center gap-x-12 gap-y-10 py-8 md:py-12 lg:min-h-[min(calc(100dvh-4rem),54rem)] lg:grid-cols-12">
        <div className="flex flex-col gap-10 lg:col-span-6">
          <div>
            <h1 className="display">{title}</h1>
            {sub && <p className="lede mt-6">{sub}</p>}
          </div>
          {actions}
        </div>
        <figure className="theme-dark relative flex min-w-0 flex-col overflow-hidden rounded-card lg:col-span-6">
          {visual}
          {caption && <figcaption className="p-4 text-sm text-muted">{caption}</figcaption>}
        </figure>
      </div>
    </section>
  );
}

/** Sign-in and sign-up: the form on the page grid, a photo of Dhaka beside it on wider screens. */
export function AuthShell({ title, children }: { locale: Locale; title: string; children: ReactNode }) {
  return (
    <section className="grid lg:grid-cols-2">
      <div className="hero-text py-10 md:py-16 lg:pe-12">
        <div className="max-w-md">
          <h1 className="section-title mb-8">{title}</h1>
          {children}
        </div>
      </div>
      <div className="relative min-h-[37.5rem] max-lg:hidden">
        <PhotoFill photo={PHOTOS.cityCentre} sizes="50vw" />
      </div>
    </section>
  );
}

/** Full-width photo with one short statement over it. */
export function PhotoBand({ photo, title, body }: { photo: Photo; title: string; body: string }) {
  return (
    <section className="wrap py-4">
      <div className="theme-dark relative isolate overflow-hidden rounded-card">
        <PhotoFill photo={photo} sizes="(min-width: 1440px) 1376px, 100vw" className="-z-20" />
        <div aria-hidden className="photo-scrim absolute inset-0 -z-10" />
        <PhotoCredit photo={photo} />
        <div className="px-6 py-20 md:px-12 md:py-28">
          <h2 className="section-title max-w-3xl">{title}</h2>
          <p className="lede mt-4">{body}</p>
        </div>
      </div>
    </section>
  );
}

/** Left title, right content, on the 16-column grid. */
export function SplitSection({ title, intro, children, className = "" }: {
  title: ReactNode;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`wrap section grid gap-x-8 gap-y-8 lg:grid-cols-16 ${className}`}>
      <div className="lg:col-span-5">
        <h2 className="section-title">{title}</h2>
        {intro && <div className="mt-4">{intro}</div>}
      </div>
      <div className="min-w-0 lg:col-span-11">{children}</div>
    </div>
  );
}

/** Native disclosure list for FAQs. */
export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div>
      {items.map((item) => (
        <details key={item.q} className="acc">
          <summary>{item.q}</summary>
          <p className="acc-body">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
