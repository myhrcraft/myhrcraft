import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { db } from "@/lib/db";
import { formatDate, resolveLocale, tr } from "@/lib/i18n";
import { ticketQrSvg } from "@/lib/tickets";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your ticket", robots: { index: false, follow: false } };

const COPY = {
  en: { ticket: "Your ticket", name: "Name", date: "Starts on", venue: "Venue", show: "Show this QR code at the door.", attended: "Checked in", pending: "Your seat is not confirmed yet. Your ticket becomes valid once payment is received.", print: "Print ticket" },
  bn: { ticket: "আপনার টিকিট", name: "নাম", date: "শুরুর তারিখ", venue: "ভেন্যু", show: "দরজায় এই QR কোড দেখান।", attended: "চেক-ইন সম্পন্ন", pending: "আপনার আসন এখনো নিশ্চিত হয়নি। পেমেন্ট পাওয়ার পর টিকিট বৈধ হবে।", print: "টিকিট প্রিন্ট করুন" },
};

export default async function TicketPage({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const locale = await resolveLocale(params);
  const { token } = await params;
  const registration = await db.registration.findUnique({ where: { ticketToken: token }, include: { batch: true } });
  if (!registration) notFound();
  const c = COPY[locale];
  const confirmed = registration.status === "CONFIRMED";
  const svg = confirmed ? await ticketQrSvg(token) : null;
  return (
    <div className="wrap section narrow">
      <h1 className="section-title">{c.ticket}</h1>
      <div className="card mt-6 p-6">
        <h2 className="text-xl">{tr(locale, registration.batch.titleEn, registration.batch.titleBn)}</h2>
        <dl className="mt-3 space-y-1 text-[0.9375rem]">
          <div><dt className="inline text-muted">{c.name}: </dt><dd className="inline font-medium">{registration.name}</dd></div>
          <div><dt className="inline text-muted">{c.date}: </dt><dd className="inline font-medium">{formatDate(locale, registration.batch.startsAt)}</dd></div>
          <div><dt className="inline text-muted">{c.venue}: </dt><dd className="inline font-medium">{tr(locale, registration.batch.venueEn, registration.batch.venueBn)}, {registration.batch.venueAddress}</dd></div>
        </dl>
        {svg ? (
          <>
            <div className="mt-5 max-w-64 bg-white p-3" role="img" aria-label="QR ticket" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="mt-3 text-sm text-muted">{registration.attendedAt ? c.attended : c.show}</p>
          </>
        ) : (
          <p className="tag tag-warn mt-4 h-auto py-1.5">{c.pending}</p>
        )}
      </div>
      {svg && <div className="no-print mt-5"><PrintButton label={c.print} /></div>}
    </div>
  );
}
