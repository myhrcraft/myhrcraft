import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { LeadForm } from "@/components/forms/lead-form";
import { EndCta, WhatsAppLink } from "@/components/page-cta";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { formatBdt, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

const COPY = {
  en: {
    title: "Monthly HR plans for SMEs",
    desc: "An outsourced HR team for small and medium companies in Bangladesh, on a monthly plan priced by headcount.",
    h1: "Your HR team, on a monthly plan",
    sub: "For companies too small for a full HR department and too big to leave HR to chance.",
    perMonth: "per month",
    employees: "employees",
    upTo: "Up to",
    over: "Over",
    choose: "Start my HR plan",
    formTitle: "Start your HR plan",
    formBody: "We will call to confirm your headcount and start date.",
    plan: "Plan",
    done: "Thank you. We have your request.",
    doneBody: "We will call you within one working day to set up your plan.",
    empty: "Plan prices are being finalised. Talk to us and we will quote for your headcount.",
    whatsapp: "Talk to us on WhatsApp",
    endTitle: "Not sure which plan fits?",
    endBody: "Tell us how many people you employ and what is taking up your time.",
    endCta: "Book a free HR check",
  },
  bn: {
    title: "SME-এর জন্য মাসিক HR প্ল্যান",
    desc: "বাংলাদেশের ছোট ও মাঝারি প্রতিষ্ঠানের জন্য আউটসোর্সড HR টিম, কর্মীসংখ্যা অনুযায়ী মাসিক প্ল্যানে।",
    h1: "আপনার HR টিম, মাসিক প্ল্যানে",
    sub: "যেসব প্রতিষ্ঠান পূর্ণাঙ্গ HR বিভাগের জন্য ছোট, কিন্তু HR-কে অবহেলা করার জন্য বড়।",
    perMonth: "প্রতি মাসে",
    employees: "জন কর্মী",
    upTo: "সর্বোচ্চ",
    over: "এর বেশি",
    choose: "আমার HR প্ল্যান শুরু করুন",
    formTitle: "আপনার HR প্ল্যান শুরু করুন",
    formBody: "কর্মীসংখ্যা ও শুরুর তারিখ নিশ্চিত করতে আমরা ফোন করব।",
    plan: "প্ল্যান",
    done: "ধন্যবাদ। আপনার অনুরোধ পেয়েছি।",
    doneBody: "প্ল্যান চালু করতে আমরা এক কর্মদিবসের মধ্যে ফোন করব।",
    empty: "প্ল্যানের মূল্য চূড়ান্ত করা হচ্ছে। আমাদের সঙ্গে কথা বলুন, কর্মীসংখ্যা অনুযায়ী মূল্য জানাব।",
    whatsapp: "WhatsApp-এ কথা বলুন",
    endTitle: "কোন প্ল্যান উপযুক্ত নিশ্চিত নন?",
    endBody: "আপনার কর্মীসংখ্যা এবং কোন কাজে সময় চলে যাচ্ছে তা জানান।",
    endCta: "ফ্রি HR চেক বুক করুন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/sme-plans", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function SmePlansPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const dict = getDict(locale);
  const [settings, plans] = await Promise.all([
    getSettings(),
    db.smePlan.findMany({ where: { published: true }, orderBy: { sort: "asc" } }),
  ]);

  return (
    <>
      <PageHero
        photo={PHOTOS.teamDiscussion}
        title={c.h1}
        sub={c.sub}
        actions={settings.whatsapp && (
          <p className="inline-flex items-center gap-3">
            <WhatsAppLink number={settings.whatsapp} label={c.whatsapp} />
            <span className="text-sm text-muted">{c.whatsapp}</span>
          </p>
        )}
      />

      <section className="wrap section">
        {plans.length === 0 ? (
          <p className="tile h-auto text-muted">{c.empty}</p>
        ) : (
          <ul className={`grid gap-3 ${plans.length >= 3 ? "lg:grid-cols-3" : "md:grid-cols-2"}`}>
            {plans.map((plan) => (
              <li key={plan.id} className="tile">
                <h2 className="text-2xl">{tr(locale, plan.nameEn, plan.nameBn)}</h2>
                <p className="meta mt-2">
                  {plan.maxHeadcount
                    ? `${formatNumber(locale, plan.minHeadcount)}-${formatNumber(locale, plan.maxHeadcount)} ${c.employees}`
                    : `${formatNumber(locale, plan.minHeadcount)}+ ${c.employees}`}
                </p>
                <p className="mt-10 text-4xl">
                  {formatBdt(locale, plan.priceBdt)} <span className="text-sm font-normal text-muted">{c.perMonth}</span>
                </p>
                <ul className="mt-6">
                  {(locale === "bn" && plan.featuresBn.length ? plan.featuresBn : plan.featuresEn).map((feature) => (
                    <li key={feature} className="flex gap-3 border-t border-line py-2.5 text-[0.9375rem]">
                      <CheckCircle size={18} className="mt-0.5 flex-none text-accent" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="start" className="border-t border-line">
        <div className="wrap section grid gap-x-8 gap-y-8 lg:grid-cols-16">
          <div className="lg:col-span-6">
            <h2 className="section-title">{c.formTitle}</h2>
            <p className="mt-4 max-w-[42ch] text-muted">{c.formBody}</p>
          </div>
          <div className="tile h-auto lg:col-span-10">
          <LeadForm
            locale={locale}
            dict={dict.form}
            kind="SME_PLAN"
            source="sme_plans"
            submit={c.choose}
            successTitle={c.done}
            successBody={c.doneBody}
            reassurance={dict.form.consent}
          >
            {plans.length > 0 && (
              <fieldset>
                <legend className="label mb-2">{c.plan}</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {plans.map((plan) => (
                    <label key={plan.id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-field bg-bg p-3 has-checked:bg-accent-soft has-checked:shadow-[inset_0_0_0_1px_var(--accent)]">
                      <input type="radio" name="plan" value={plan.slug} />
                      <span className="text-sm font-medium">{tr(locale, plan.nameEn, plan.nameBn)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </LeadForm>
          </div>
        </div>
      </section>

      <EndCta
        locale={locale}
        settings={settings}
        heading={c.endTitle}
        body={c.endBody}
        primary={{ href: "/book", label: c.endCta, id: "sme_book_check" }}
      />
    </>
  );
}
