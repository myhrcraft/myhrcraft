import { ArrowRight, LinkedinLogo } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import portrait from "@/assets/photos/founder/emdadul-karim.jpg";
import officePortrait from "@/assets/photos/founder/emdadul-karim-office.jpg";
import { FOUNDER } from "@/content/founder";
import type { Locale } from "@/lib/i18n";
import { founderLdId, siteUrl } from "@/lib/seo";

const founderId = () => founderLdId();
const altText = (locale: Locale) => `${FOUNDER.name[locale]}, ${FOUNDER.role[locale]}`;

/**
 * About page banner: his studio portrait on the dark theme, lit by a stage light, with MYHRCRAFT's heading beside it.
 * It is a designed banner from a real photo, not a staged event photo. The light is blended over the photo
 * (screen) because his hair is as dark as the backdrop, so a cut-out would lose it.
 */
export function FounderHero({ locale, title, sub, actions }: { locale: Locale; title: ReactNode; sub: ReactNode; actions?: ReactNode }) {
  const c = COPY[locale];
  return (
    <section className="theme-dark relative isolate overflow-hidden bg-bg">
      <div className="lg:grid lg:min-h-[42rem] lg:grid-cols-2">
        <div className="hero-text relative z-10 flex flex-col justify-center py-12 md:py-20 lg:order-1 lg:pe-12">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">{c.heroEyebrow}</p>
          <h1 className="display mt-4">{title}</h1>
          <div className="lede mt-5">{sub}</div>
          {actions && <div className="mt-8">{actions}</div>}
        </div>
        <div className="relative h-[26rem] sm:h-[32rem] lg:order-2 lg:h-auto">
          <Image
            src={portrait}
            alt={altText(locale)}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            placeholder="blur"
            preload
            fetchPriority="high"
            className="object-contain object-right-bottom [mask-image:linear-gradient(to_right,transparent,black_18%)]"
          />
          <p className="absolute bottom-6 start-4 rounded-[var(--radius-card)] bg-pop px-5 py-3 text-[#0d1a13] md:bottom-10 md:start-8">
            <span className="block text-lg font-semibold md:text-xl">{FOUNDER.name[locale]}</span>
            <span className="block text-sm text-[#173d27]">{FOUNDER.role[locale]}</span>
          </p>
        </div>
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 mix-blend-screen [background:radial-gradient(ellipse_26%_62%_at_76%_-6%,rgba(190,255,215,0.26),transparent_72%),radial-gradient(ellipse_55%_70%_at_0%_100%,rgba(20,199,107,0.20),transparent_70%)] max-lg:[background:radial-gradient(ellipse_70%_40%_at_50%_-4%,rgba(190,255,215,0.22),transparent_72%)]"
      />
      <div className="relative z-10 border-t border-line">
        <p className="wrap py-5 text-sm text-muted">
          <span className="font-semibold text-ink">{c.careerIncludes}</span>{" "}
          {c.highlights.join(" · ")}
        </p>
      </div>
    </section>
  );
}

/** Office portrait with a name plate. The name is text, so search engines and screen readers read it. */
export function FounderPhotoCard({ locale, sizes, lead = false }: { locale: Locale; sizes: string; lead?: boolean }) {
  return (
    <figure className="theme-dark relative isolate aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-bg">
      <Image
        src={officePortrait}
        alt={altText(locale)}
        fill
        sizes={sizes}
        placeholder="blur"
        preload={lead}
        fetchPriority={lead ? "high" : undefined}
        className="-z-10 object-cover object-top"
      />
      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest via-forest/80 to-transparent px-6 pb-6 pt-24 md:px-8 md:pb-8">
        <span aria-hidden className="block h-1.5 w-12 rounded-full bg-pop" />
        <span className="mt-4 block text-2xl font-semibold tracking-tight md:text-3xl">{FOUNDER.name[locale]}</span>
        <span className="mt-1 block text-sm text-muted">{FOUNDER.role[locale]}</span>
      </figcaption>
    </figure>
  );
}

const COPY = {
  en: {
    heroEyebrow: "Founder-led HR consultancy, Dhaka",
    careerIncludes: "Founder's career includes:",
    highlights: ["Head of HR, Walton Group", "Senior Manager OD, Bata", "Head of HR & Admin, Lotto BD", "PGD HR faculty since 2019"],
    eyebrow: "Founder & CEO",linkedin: "Connect on LinkedIn", book: "Book a call with MYHRCRAFT", expertise: "Areas of expertise", career: "Career", careerSub: "Twenty years in HR, from management trainee to Head of HR and General Manager. Newest first.", credentials: "Credentials", more: "Read his full profile" },
  bn: {
    heroEyebrow: "প্রতিষ্ঠাতার নেতৃত্বে HR কনসালটেন্সি, ঢাকা",
    careerIncludes: "প্রতিষ্ঠাতার কর্মজীবনে:",
    highlights: ["হেড অব HR, ওয়ালটন গ্রুপ", "সিনিয়র ম্যানেজার OD, বাটা", "হেড অব HR ও অ্যাডমিন, লোটো বিডি", "২০১৯ থেকে PGD HR ফ্যাকাল্টি"],
    eyebrow: "প্রতিষ্ঠাতা ও প্রধান নির্বাহী",linkedin: "LinkedIn-এ যুক্ত হোন", book: "MYHRCRAFT-এর সাথে কল বুক করুন", expertise: "দক্ষতার ক্ষেত্র", career: "কর্মজীবন", careerSub: "মানবসম্পদে বিশ বছর, ম্যানেজমেন্ট ট্রেইনি থেকে হেড অব HR ও জেনারেল ম্যানেজার। সাম্প্রতিকটি আগে।", credentials: "যোগ্যতা", more: "পূর্ণ প্রোফাইল পড়ুন" },
};

function Career({ locale }: { locale: Locale }) {
  const c = COPY[locale];
  return (
    <section className="border-t border-line">
      <div className="wrap section grid gap-x-8 gap-y-8 lg:grid-cols-16">
        <div className="lg:col-span-5">
          <h2 className="section-title">{c.career}</h2>
          <p className="mt-4 max-w-[34ch] text-muted">{c.careerSub}</p>
        </div>
        <ol className="border-b border-line lg:col-span-11">
          {FOUNDER.career.map((job) => (
            <li key={`${job.org}-${job.period.en}`} className="grid gap-x-8 gap-y-2 border-t border-line py-6 md:grid-cols-[11rem_1fr]">
              <p className="text-sm text-muted">
                <span className="block font-semibold text-ink">{job.period[locale]}</span>
                {job.place[locale]}
              </p>
              <div className="min-w-0">
                <h3 className="text-xl">{job.title}</h3>
                <p className="mt-1 font-semibold text-muted">{job.org}</p>
                {job.points[locale].length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 ps-5 text-[0.9375rem] text-muted marker:text-line">
                    {job.points[locale].map((point) => <li key={point.slice(0, 32)}>{point}</li>)}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Stats({ locale }: { locale: Locale }) {
  return (
    <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-line pt-5 xl:grid-cols-4">
      {FOUNDER.stats.map((stat) => (
        <div key={stat.value.en} className="flex flex-col">
          <dt className="order-2 mt-1 text-sm text-muted">{stat.label[locale]}</dt>
          <dd className="order-1 text-4xl font-semibold tracking-tight">{stat.value[locale]}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Full profile for the About page. */
export function FounderProfile({ locale }: { locale: Locale }) {
  const c = COPY[locale];
  return (
    <>
      <section id={FOUNDER.anchor} aria-labelledby="founder-name" className="scroll-mt-16 border-b border-line">
        <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16">
          <div className="lg:col-span-6">
            <FounderPhotoCard locale={locale} sizes="(min-width: 1024px) 36vw, 100vw" />
          </div>
          <div className="min-w-0 lg:col-span-9 lg:col-start-8">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">{c.eyebrow}</p>
            <h2 id="founder-name" className="section-title mt-3">{FOUNDER.name[locale]}</h2>
            <p className="lede mt-5">{FOUNDER.headline[locale]}</p>
            {FOUNDER.intro[locale].map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="mt-5 max-w-[68ch] text-muted">{paragraph}</p>
            ))}
            <Stats locale={locale} />
            <div className="btn-set mt-10">
              <a href={FOUNDER.linkedin} rel="noopener me" target="_blank" data-cta="founder_linkedin" className="btn btn-primary">
                {c.linkedin}
                <LinkedinLogo size={20} aria-hidden />
              </a>
              <Link href={`/${locale}/book`} data-cta="founder_book_call" className="btn btn-secondary">{c.book}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="theme-dark">
        <div className="wrap grid gap-x-8 gap-y-6 py-16 md:py-24 lg:grid-cols-16">
          <h2 className="section-title lg:col-span-5">{FOUNDER.vision.title[locale]}</h2>
          <p className="text-2xl font-medium leading-snug tracking-tight md:text-3xl lg:col-span-11">{FOUNDER.vision.body[locale]}</p>
        </div>
      </section>

      <section className="wrap section">
        <h2 className="section-title">{c.expertise}</h2>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FOUNDER.expertise.map((item) => (
            <li key={item.t.en}>
              <div className="tile tile-hover min-h-[11rem]">
                <h3 className="text-xl">{item.t[locale]}</h3>
                <p className="mt-3 text-[0.9375rem] text-muted">{item.b[locale]}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Career locale={locale} />

      <section className="wrap section border-t border-line">
        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-16">
          <h2 className="section-title lg:col-span-5">{c.credentials}</h2>
          <dl className="border-b border-line lg:col-span-11">
            {FOUNDER.credentials.map((item) => (
              <div key={item.t.en} className="grid gap-1 border-t border-line py-4 md:grid-cols-[10rem_1fr] md:gap-8">
                <dt className="text-sm text-muted">{item.kind[locale]}</dt>
                <dd>{item.t[locale]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

/** Short block for the home page, linking to the full profile. */
export function FounderTeaser({ locale, title }: { locale: Locale; title: string }) {
  const c = COPY[locale];
  return (
    <section aria-labelledby="founder-teaser" className="border-t border-line">
      <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16 lg:items-center">
        <div className="sm:max-w-sm lg:col-span-5 lg:max-w-none">
          <FounderPhotoCard locale={locale} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 24rem, 100vw" />
        </div>
        <div className="min-w-0 lg:col-span-10 lg:col-start-7">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">{title}</p>
          <h2 id="founder-teaser" className="section-title mt-3">{FOUNDER.name[locale]}</h2>
          <p className="lede mt-5">{FOUNDER.teaser[locale]}</p>
          <Stats locale={locale} />
          <Link href={`/${locale}/about#${FOUNDER.anchor}`} data-cta="home_founder" className="link mt-8 inline-flex items-center gap-2">
            {c.more}
            <ArrowRight size={20} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** schema.org Person, so search engines can tie his name to MYHRCRAFT and to his LinkedIn profile. */
export function founderLd(locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": founderId(),
    name: FOUNDER.name.en,
    alternateName: [FOUNDER.name.bn, "Emdadul Karim"],
    jobTitle: FOUNDER.jobTitle,
    description: FOUNDER.headline[locale],
    image: `${siteUrl()}${portrait.src}`,
    url: `${siteUrl()}/${locale}/about#${FOUNDER.anchor}`,
    sameAs: [FOUNDER.linkedin],
    worksFor: { "@type": "Organization", name: "MYHRCRAFT", url: siteUrl() },
    address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Northern University Bangladesh" },
    knowsAbout: FOUNDER.knowsAbout,
    hasCredential: FOUNDER.credentials
      .filter((item) => item.kind.en === "Certification")
      .map((item) => ({ "@type": "EducationalOccupationalCredential", name: item.t.en, credentialCategory: "certificate" })),
  };
}

