import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import type { Metadata } from "next";
import Link from "next/link";
import { PostRowItem } from "@/components/cards";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { MobileCtaBar } from "@/components/page-cta";
import { getDict } from "@/lib/dict";
import { resolveLocale } from "@/lib/i18n";
import { BLOG_CATEGORIES, publishedPosts } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const COPY = {
  en: {
    title: "HR blog: labour law, recruitment and payroll",
    desc: "Practical HR guides for Bangladesh on labour law, recruitment, payroll and leadership, with free templates.",
    h1: "Blogs that matter",
    sub: "Practical guides on Bangladeshi labour law, recruitment, payroll and leadership.",
    all: "All",
    empty: "New articles are on the way.",
    templates: "Free HR templates",
    subscribe: "Subscribe to the HR brief",
  },
  bn: {
    title: "HR ব্লগ: শ্রম আইন, নিয়োগ ও পে-রোল",
    desc: "শ্রম আইন, নিয়োগ, পে-রোল ও নেতৃত্ব নিয়ে বাংলাদেশের জন্য ব্যবহারিক HR গাইড, ফ্রি টেমপ্লেটসহ।",
    h1: "যে লেখাগুলো কাজে লাগে",
    sub: "বাংলাদেশের শ্রম আইন, নিয়োগ, পে-রোল ও নেতৃত্ব নিয়ে ব্যবহারিক গাইড।",
    all: "সব",
    empty: "নতুন লেখা আসছে।",
    templates: "ফ্রি HR টেমপ্লেট",
    subscribe: "HR ব্রিফ সাবস্ক্রাইব করুন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/blog", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function BlogPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const locale = await resolveLocale(params);
  const { category } = await searchParams;
  const c = COPY[locale];
  const dict = getDict(locale);
  const active = category && BLOG_CATEGORIES[category] ? category : undefined;
  const [settings, posts] = await Promise.all([getSettings(), publishedPosts(undefined, active)]);
  // Each language lists only what has been written in that language.
  const visible = posts.filter((post) => (locale === "bn" ? post.bodyBn : post.bodyEn));
  const pill = (on: boolean) => `chip ${on ? "chip-on" : ""}`;

  return (
    <>
    <PageHero photo={PHOTOS.park} title={c.h1} sub={c.sub} />
    <div className="wrap section grid gap-x-8 gap-y-12 lg:grid-cols-16">
      <div className="min-w-0 lg:col-span-11">
        <ul className="flex flex-wrap gap-2">
          <li><Link href={`/${locale}/blog`} className={pill(!active)}>{c.all}</Link></li>
          {Object.entries(BLOG_CATEGORIES).map(([key, value]) => (
            <li key={key}><Link href={`/${locale}/blog?category=${key}`} className={pill(active === key)}>{value[locale]}</Link></li>
          ))}
        </ul>
        {visible.length === 0 ? (
          <p className="mt-8 text-muted">{c.empty}</p>
        ) : (
          <div className="mt-8 border-b border-line">
            {visible.map((post) => <PostRowItem key={post.id} locale={locale} post={post} />)}
          </div>
        )}
      </div>
      <aside className="space-y-px lg:col-span-5">
        <div className="tile h-auto">
          <p className="text-xl">{dict.footer.newsletterTitle}</p>
          <p className="mb-3 mt-1 text-sm text-muted">{dict.footer.newsletterBody}</p>
          <NewsletterForm locale={locale} source="blog_sidebar" label={dict.footer.email} cta={dict.footer.newsletterCta} done={dict.footer.newsletterDone} />
        </div>
        <Link href={`/${locale}/templates`} className="tile h-auto text-xl" data-cta="blog_templates">{c.templates}</Link>
      </aside>
      <MobileCtaBar locale={locale} settings={settings} primary={{ href: "/book", label: dict.nav.bookCheck, id: "blog_book_check" }} />
    </div>
    </>
  );
}
