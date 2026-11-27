import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import type { Metadata } from "next";
import { BatchCard } from "@/components/cards";
import { LeadForm } from "@/components/forms/lead-form";
import { MobileCtaBar } from "@/components/page-cta";
import { getDict } from "@/lib/dict";
import { resolveLocale } from "@/lib/i18n";
import { upcomingBatches } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

const COPY = {
  en: {
    title: "HR training in Dhaka: classroom batches",
    desc: "Classroom HR courses in Bangladesh with dates, venue, seats left and early-bird prices. Pay online to confirm your seat.",
    h1: "Classroom HR batches",
    sub: "Learn face to face with practising trainers. Pay online to confirm your seat, and we email your QR ticket.",
    empty: "No batches are open right now. Send a request below, or check back soon.",
    inHouseTitle: "Book a private batch for your company",
    inHouseBody: "We run any course as an in-house batch at your office, on dates that suit your team.",
    inHouseSubmit: "Request an in-house batch",
    done: "Thank you. We have your request.",
    doneBody: "We will call you within one working day to discuss dates and topics.",
    messageLabel: "Topics and number of participants",
    primary: "Reserve my seat",
    requestCta: "Request an in-house batch",
  },
  bn: {
    title: "ঢাকায় HR প্রশিক্ষণ: ক্লাসরুম ব্যাচ",
    desc: "বাংলাদেশে ক্লাসরুম HR কোর্স: তারিখ, ভেন্যু, বাকি আসন ও আর্লি বার্ড মূল্যসহ। আসন নিশ্চিত করতে অনলাইনে পেমেন্ট করুন।",
    h1: "ক্লাসরুম HR ব্যাচ",
    sub: "কর্মরত প্রশিক্ষকদের কাছে সরাসরি শিখুন। অনলাইনে পেমেন্টে আসন নিশ্চিত করুন, QR টিকিট ইমেইলে পাবেন।",
    empty: "এখন কোনো ব্যাচ খোলা নেই। নিচে অনুরোধ পাঠান অথবা পরে আবার দেখুন।",
    inHouseTitle: "আপনার প্রতিষ্ঠানের জন্য ব্যক্তিগত ব্যাচ বুক করুন",
    inHouseBody: "যেকোনো কোর্স আপনার অফিসে, আপনার টিমের সুবিধামতো তারিখে ইন-হাউস ব্যাচ হিসেবে চালানো হয়।",
    inHouseSubmit: "ইন-হাউস ব্যাচের অনুরোধ করুন",
    done: "ধন্যবাদ। আপনার অনুরোধ পেয়েছি।",
    doneBody: "তারিখ ও বিষয় নিয়ে আলোচনার জন্য আমরা এক কর্মদিবসের মধ্যে ফোন করব।",
    messageLabel: "বিষয় ও অংশগ্রহণকারীর সংখ্যা",
    primary: "আমার আসন নিশ্চিত করুন",
    requestCta: "ইন-হাউস ব্যাচের অনুরোধ করুন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/offline-courses", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function OfflineCoursesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const dict = getDict(locale);
  const [settings, batches] = await Promise.all([getSettings(), upcomingBatches()]);
  const first = batches.find((batch) => batch.seatsLeft > 0);
  return (
    <>
      <PageHero photo={PHOTOS.classroom} title={c.h1} sub={c.sub} />
      <section className="wrap section">
        {batches.length === 0 ? (
          <p className="tile h-auto text-muted">{c.empty}</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch) => <li key={batch.id}><BatchCard locale={locale} batch={batch} /></li>)}
          </ul>
        )}
      </section>
      <section id="in-house" className="border-t border-line">
        <div className="wrap section grid gap-x-8 gap-y-8 lg:grid-cols-16">
          <div className="lg:col-span-6">
            <h2 className="section-title">{c.inHouseTitle}</h2>
            <p className="mt-4 max-w-[42ch] text-muted">{c.inHouseBody}</p>
          </div>
          <div className="tile h-auto lg:col-span-10">
          <LeadForm
            locale={locale}
            dict={dict.form}
            kind="IN_HOUSE"
            source="offline_courses"
            fields={["company", "size", "message"]}
            messageLabel={c.messageLabel}
            submit={c.inHouseSubmit}
            successTitle={c.done}
            successBody={c.doneBody}
            reassurance={dict.form.consent}
          />
          </div>
        </div>
      </section>
      <MobileCtaBar
        locale={locale}
        settings={settings}
        primary={first ? { href: `/offline-courses/${first.slug}`, label: c.primary, id: "offline_reserve" } : { href: "/offline-courses#in-house", label: c.requestCta, id: "offline_in_house" }}
      />
    </>
  );
}
