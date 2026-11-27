import { PhotoFill } from "@/components/page-hero";
import { PHOTOS } from "@/lib/photos";
import type { Metadata } from "next";
import { LeadForm } from "@/components/forms/lead-form";
import { getDict } from "@/lib/dict";
import { resolveLocale, tr } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;

const COPY = {
  en: {
    title: "Contact MYHRCRAFT",
    desc: "Talk to MYHRCRAFT about HR consultancy, training or hiring certified HR talent.",
    h1: "Talk to us",
    sub: "Tell us what you need. We reply within one working day.",
    send: "Send my message",
    done: "Thank you. Your message reached us.",
    doneBody: "We will reply within one working day.",
    phone: "Phone",
    email: "Email",
    office: "Office",
    whatsapp: "WhatsApp",
  },
  bn: {
    title: "MYHRCRAFT-এর সঙ্গে যোগাযোগ",
    desc: "HR কনসালটেন্সি, প্রশিক্ষণ বা সনদপ্রাপ্ত HR কর্মী নিয়োগ নিয়ে MYHRCRAFT-এর সঙ্গে কথা বলুন।",
    h1: "আমাদের সঙ্গে কথা বলুন",
    sub: "আপনার প্রয়োজন জানান। আমরা এক কর্মদিবসের মধ্যে উত্তর দিই।",
    send: "বার্তা পাঠান",
    done: "ধন্যবাদ। আপনার বার্তা পেয়েছি।",
    doneBody: "আমরা এক কর্মদিবসের মধ্যে উত্তর দেব।",
    phone: "ফোন",
    email: "ইমেইল",
    office: "অফিস",
    whatsapp: "WhatsApp",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/contact", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const dict = getDict(locale);
  const settings = await getSettings();
  const address = tr(locale, settings.addressEn, settings.addressBn);
  return (
    <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16">
      <div className="lg:col-span-7">
        <h1 className="display">{c.h1}</h1>
        <p className="lede mt-5">{c.sub}</p>
        <dl className="mt-8 space-y-4">
          {settings.phone && <div><dt className="text-sm text-muted">{c.phone}</dt><dd><a className="font-medium hover:text-accent" href={`tel:${settings.phone}`}>{settings.phone}</a></dd></div>}
          {settings.whatsapp && <div><dt className="text-sm text-muted">{c.whatsapp}</dt><dd><a className="font-medium hover:text-accent" data-cta="contact_whatsapp" href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`} rel="noopener">+{settings.whatsapp.replace(/\D/g, "")}</a></dd></div>}
          {settings.email && <div><dt className="text-sm text-muted">{c.email}</dt><dd><a className="font-medium hover:text-accent" href={`mailto:${settings.email}`}>{settings.email}</a></dd></div>}
          {address && <div><dt className="text-sm text-muted">{c.office}</dt><dd className="font-medium">{address}</dd></div>}
        </dl>
        <div className="relative mt-8 aspect-[16/9] max-lg:hidden">
          <PhotoFill photo={PHOTOS.teamTable} sizes="40vw" />
        </div>
      </div>
      <div className="tile h-auto lg:col-span-9">
        <LeadForm
          locale={locale}
          dict={dict.form}
          kind="CONTACT"
          source="contact_page"
          fields={["company", "size", "message"]}
          submit={c.send}
          successTitle={c.done}
          successBody={c.doneBody}
          reassurance={dict.form.consent}
        />
      </div>
    </div>
  );
}
