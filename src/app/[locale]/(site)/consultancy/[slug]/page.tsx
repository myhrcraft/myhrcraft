import { PHOTOS } from "@/lib/photos";
import { FaqList, PageHero } from "@/components/page-hero";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LeadForm } from "@/components/forms/lead-form";
import { EndCta } from "@/components/page-cta";
import { getService } from "@/content/services";
import { getDict } from "@/lib/dict";
import { formatNumber, resolveLocale } from "@/lib/i18n";
import { breadcrumbLd, faqLd, JsonLd, pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

type Params = Promise<{ locale: string; slug: string }>;

const COPY = {
  en: {
    forWho: "Who it is for",
    deliver: "What you receive",
    steps: "How it works",
    proposal: "Request a proposal",
    proposalBody: "Tell us about your company and we will send a fixed-fee proposal.",
    send: "Request a proposal",
    done: "Thank you. We have your request.",
    doneBody: "We will call you within one working day to understand your needs.",
    primary: "Book a free HR check",
    reassure: "Free, 30 minutes, no obligation",
    endTitle: "Not sure this is what you need?",
    endBody: "Book the free check and we will tell you honestly.",
    back: "All consultancy services",
    home: "Home",
    consultancy: "Consultancy",
  },
  bn: {
    forWho: "কাদের জন্য",
    deliver: "আপনি যা পাবেন",
    steps: "যেভাবে কাজ হয়",
    proposal: "প্রস্তাবের অনুরোধ করুন",
    proposalBody: "আপনার প্রতিষ্ঠান সম্পর্কে জানান, আমরা নির্ধারিত ফি-র প্রস্তাব পাঠাব।",
    send: "প্রস্তাবের অনুরোধ করুন",
    done: "ধন্যবাদ। আপনার অনুরোধ পেয়েছি।",
    doneBody: "আপনার প্রয়োজন বুঝতে আমরা এক কর্মদিবসের মধ্যে ফোন করব।",
    primary: "ফ্রি HR চেক বুক করুন",
    reassure: "ফ্রি, ৩০ মিনিট, কোনো বাধ্যবাধকতা নেই",
    endTitle: "নিশ্চিত নন এটাই আপনার দরকার কি না?",
    endBody: "ফ্রি চেক বুক করুন, আমরা সৎভাবে জানাব।",
    back: "সব কনসালটেন্সি সেবা",
    home: "হোম",
    consultancy: "কনসালটেন্সি",
  },
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  return pageMeta({ locale, path: `/consultancy/${slug}`, title: service.title[locale], description: service.summary[locale] });
}

export default async function ServicePage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();
  const c = COPY[locale];
  const dict = getDict(locale);
  const settings = await getSettings();
  const faq = service.faq.map((item) => ({ q: item.q[locale], a: item.a[locale] }));

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(locale, [
            { name: c.home, path: "" },
            { name: c.consultancy, path: "/consultancy" },
            { name: service.title[locale], path: `/consultancy/${slug}` },
          ]),
          faqLd(faq),
        ]}
      />
      <PageHero
        photo={PHOTOS.avenue}
        crumbs={[{ label: c.home, href: `/${locale}` }, { label: c.consultancy, href: `/${locale}/consultancy` }, { label: service.title[locale] }]}
        title={service.title[locale]}
        sub={service.summary[locale]}
      />
      <div className="wrap section grid gap-x-8 gap-y-12 lg:grid-cols-16">
        <div className="min-w-0 lg:col-span-9">
          <h2 className="text-2xl md:text-3xl">{c.forWho}</h2>
          <p className="mt-3 max-w-[62ch] text-muted">{service.forWho[locale]}</p>

          <h2 className="mt-14 text-2xl md:text-3xl">{c.deliver}</h2>
          <ul className="mt-5 grid gap-x-8 sm:grid-cols-2">
            {service.deliverables[locale].map((item) => (
              <li key={item} className="flex gap-3 border-t border-line py-3">
                <CheckCircle size={20} className="mt-0.5 flex-none text-accent" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-14 text-2xl md:text-3xl">{c.steps}</h2>
          <ol className="mt-5">
            {service.steps[locale].map((step, index) => (
              <li key={step} className="grid grid-cols-[2.5rem_1fr] border-t border-line py-3">
                <span className="meta pt-0.5">{formatNumber(locale, index + 1)}</span>
                {step}
              </li>
            ))}
          </ol>

          <h2 className="mt-14 text-2xl md:text-3xl">{dict.common.faq}</h2>
          <div className="mt-5"><FaqList items={faq} /></div>
        </div>
        <aside className="lg:col-span-7">
          <div className="tile h-auto lg:sticky lg:top-16">
            <h2 className="text-2xl">{c.proposal}</h2>
            <p className="mb-4 mt-1 text-sm text-muted">{c.proposalBody}</p>
            <LeadForm
              locale={locale}
              dict={dict.form}
              kind="PROPOSAL"
              source={`service:${slug}`}
              submit={c.send}
              successTitle={c.done}
              successBody={c.doneBody}
              reassurance={dict.form.consent}
            />
          </div>
        </aside>
      </div>
      <EndCta
        locale={locale}
        settings={settings}
        heading={c.endTitle}
        body={c.endBody}
        primary={{ href: "/book", label: c.primary, id: `service_${slug}_book_check` }}
        reassurance={c.reassure}
      />
    </>
  );
}
