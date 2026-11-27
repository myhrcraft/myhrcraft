import type { Metadata } from "next";
import { HealthCheckForm } from "@/components/forms/health-check-form";
import { getDict } from "@/lib/dict";
import { resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

const COPY = {
  en: {
    title: "2-minute HR health check",
    desc: "Answer 10 quick questions, get an instant HR score for your company, and receive the report by email. Free.",
    h1: "Take the 2-minute HR health check",
    sub: "Ten questions, an instant score and a report in your inbox.",
  },
  bn: {
    title: "২ মিনিটের HR হেলথ চেক",
    desc: "১০টি ছোট প্রশ্নের উত্তর দিন, আপনার প্রতিষ্ঠানের HR স্কোর সঙ্গে সঙ্গে পান, রিপোর্ট ইমেইলে পান। ফ্রি।",
    h1: "২ মিনিটের HR হেলথ চেক দিন",
    sub: "দশটি প্রশ্ন, তাৎক্ষণিক স্কোর এবং ইমেইলে রিপোর্ট।",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/health-check", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function HealthCheckPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  return (
    <div className="wrap section narrow">
      <h1 className="text-4xl md:text-5xl">{c.h1}</h1>
      <p className="lede mt-4">{c.sub}</p>
      <div className="mt-8">
        <HealthCheckForm locale={locale} dict={getDict(locale).form} />
      </div>
    </div>
  );
}
