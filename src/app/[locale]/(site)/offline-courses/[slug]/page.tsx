import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import { CalendarBlank, Clock, MapPin, Tag, UsersThree } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaPair, MobileCtaBar } from "@/components/page-cta";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { batchPrice } from "@/lib/exam-logic";
import { formatBdt, formatDate, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { batchSeatsLeft } from "@/lib/queries";
import { breadcrumbLd, JsonLd, pageMeta, siteUrl } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

type Params = Promise<{ locale: string; slug: string }>;

const COPY = {
  en: { reserve: "Reserve my seat", brochure: "Download the brochure", soldOut: "This batch is full", inHouse: "Request an in-house batch", date: "Dates", schedule: "Schedule", venue: "Venue", price: "Fee", seats: "Seats left", reassureSeats: (n: string) => `Seats left: ${n}`, batches: "Offline batches", home: "Home", endsEarly: "Early-bird price until" },
  bn: { reserve: "আমার আসন নিশ্চিত করুন", brochure: "ব্রোশার ডাউনলোড করুন", soldOut: "এই ব্যাচের আসন শেষ", inHouse: "ইন-হাউস ব্যাচের অনুরোধ করুন", date: "তারিখ", schedule: "সময়সূচি", venue: "ভেন্যু", price: "ফি", seats: "বাকি আসন", reassureSeats: (n: string) => `বাকি আসন: ${n}`, batches: "অফলাইন ব্যাচ", home: "হোম", endsEarly: "আর্লি বার্ড মূল্য যে তারিখ পর্যন্ত" },
};

async function load(slug: string) {
  return db.batch.findFirst({ where: { slug, published: true }, include: { trainer: { select: { name: true } } } });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const batch = await load(slug);
  if (!batch) return {};
  return pageMeta({ locale, path: `/offline-courses/${slug}`, title: tr(locale, batch.titleEn, batch.titleBn), description: tr(locale, batch.summaryEn, batch.summaryBn) });
}

export default async function BatchPage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const batch = await load(slug);
  if (!batch) notFound();
  const c = COPY[locale];
  const dict = getDict(locale);
  const settings = await getSettings();
  const left = await batchSeatsLeft(batch.id, batch.seats);
  const price = batchPrice(batch.priceBdt, batch.earlyBirdBdt, batch.earlyBirdUntil, new Date());
  const title = tr(locale, batch.titleEn, batch.titleBn);
  const primary =
    left > 0
      ? { href: `/checkout?type=BATCH&id=${batch.id}`, label: c.reserve, id: `batch_${slug}_reserve` }
      : { href: "/offline-courses#in-house", label: c.inHouse, id: `batch_${slug}_in_house` };

  const facts = [
    { icon: CalendarBlank, label: c.date, value: `${formatDate(locale, batch.startsAt)} - ${formatDate(locale, batch.endsAt)}` },
    { icon: Clock, label: c.schedule, value: tr(locale, batch.scheduleEn, batch.scheduleBn) },
    { icon: MapPin, label: c.venue, value: `${tr(locale, batch.venueEn, batch.venueBn)}, ${batch.venueAddress}` },
    { icon: Tag, label: c.price, value: formatBdt(locale, price.amount) },
    { icon: UsersThree, label: c.seats, value: left === 0 ? dict.common.soldOut : formatNumber(locale, left) },
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(locale, [{ name: c.home, path: "" }, { name: c.batches, path: "/offline-courses" }, { name: title, path: `/offline-courses/${slug}` }]),
          {
            "@context": "https://schema.org",
            "@type": "EducationEvent",
            name: title,
            description: tr(locale, batch.summaryEn, batch.summaryBn),
            startDate: batch.startsAt.toISOString(),
            endDate: batch.endsAt.toISOString(),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            location: { "@type": "Place", name: batch.venueEn, address: batch.venueAddress },
            organizer: { "@type": "Organization", name: "MYHRCRAFT", url: siteUrl() },
            offers: {
              "@type": "Offer",
              price: price.amount,
              priceCurrency: "BDT",
              availability: left > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
              url: `${siteUrl()}/${locale}/offline-courses/${slug}`,
            },
          },
        ]}
      />
      <PageHero
        photo={PHOTOS.classroom}
        crumbs={[{ label: c.home, href: `/${locale}` }, { label: c.batches, href: `/${locale}/offline-courses` }, { label: title }]}
        title={title}
        sub={tr(locale, batch.summaryEn, batch.summaryBn)}
      />
      <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16">
        <div className="min-w-0 lg:col-span-9">
          <div className="prose-hr" dangerouslySetInnerHTML={{ __html: renderMarkdown(tr(locale, batch.descriptionEn, batch.descriptionBn)) }} />
        </div>
        <aside className="lg:col-span-7">
          <div className="tile h-auto lg:sticky lg:top-16">
            <dl>
              {facts.map(({ icon: Icon, label, value }, index) => (
                <div key={label} className={`flex gap-3 py-3 ${index ? "border-t border-line" : "pt-0"}`}>
                  <Icon size={20} className="mt-0.5 flex-none text-accent" aria-hidden />
                  <div>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd>{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            {price.isEarlyBird && batch.earlyBirdUntil && (
              <p className="tag tag-accent mt-4">
                {c.endsEarly}: {formatDate(locale, batch.earlyBirdUntil)}
              </p>
            )}
            <div className="mt-5">
              <CtaPair
                locale={locale}
                primary={primary}
                secondary={batch.brochureUrl ? { href: batch.brochureUrl, label: c.brochure, id: `batch_${slug}_brochure` } : undefined}
                reassurance={left > 0 ? c.reassureSeats(formatNumber(locale, left)) : c.soldOut}
              />
            </div>
          </div>
        </aside>
      </div>
      <MobileCtaBar locale={locale} settings={settings} primary={primary} />
    </>
  );
}
