import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

const COPY = {
  en: { title: "Search MYHRCRAFT", desc: "Search MYHRCRAFT courses, blog posts and practice questions.", label: "Search for courses, articles or questions", cta: "Search", courses: "Courses", posts: "Articles", questions: "Practice questions", none: "Nothing matched your search. Try a shorter word." },
  bn: { title: "MYHRCRAFT-এ খুঁজুন", desc: "MYHRCRAFT-এর কোর্স, ব্লগ ও অনুশীলন প্রশ্ন খুঁজুন।", label: "কোর্স, লেখা বা প্রশ্ন খুঁজুন", cta: "খুঁজুন", courses: "কোর্স", posts: "লেখা", questions: "অনুশীলন প্রশ্ন", none: "কিছু পাওয়া যায়নি। ছোট কোনো শব্দ দিয়ে চেষ্টা করুন।" },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/search", title: COPY[locale].title, description: COPY[locale].desc, noindex: true });
}

export default async function SearchPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const q = (await searchParams).q?.trim().slice(0, 80) ?? "";
  const contains = { contains: q, mode: "insensitive" as const };
  const [courses, posts, questions] = q
    ? await Promise.all([
        db.course.findMany({ where: { published: true, OR: [{ titleEn: contains }, { titleBn: contains }, { summaryEn: contains }, { summaryBn: contains }] }, take: 10 }),
        db.post.findMany({ where: { status: "PUBLISHED", OR: [{ titleEn: contains }, { titleBn: contains }, { excerptEn: contains }, { excerptBn: contains }] }, take: 10 }),
        db.question.findMany({ where: { status: "PUBLISHED", pool: { in: ["PRACTICE", "BOTH"] }, OR: [{ stemEn: contains }, { stemBn: contains }] }, take: 10 }),
      ])
    : [[], [], []];
  const groups = [
    { title: c.courses, items: courses.map((item) => ({ href: `/courses/${item.slug}`, text: tr(locale, item.titleEn, item.titleBn) })) },
    { title: c.posts, items: posts.map((item) => ({ href: `/blog/${item.slug}`, text: tr(locale, item.titleEn, item.titleBn) })) },
    { title: c.questions, items: questions.map((item) => ({ href: `/practice/${item.slug}`, text: tr(locale, item.stemEn, item.stemBn) })) },
  ].filter((group) => group.items.length);

  return (
    <div className="wrap section narrow">
      <h1 className="text-4xl md:text-5xl">{c.title}</h1>
      <form action={`/${locale}/search`} method="get" role="search" className="mt-6 flex flex-wrap gap-2">
        <label htmlFor="q" className="sr-only">{c.label}</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder={c.label} className="input min-w-0 flex-1 basis-56" enterKeyHint="search" />
        <button type="submit" className="btn btn-primary">{c.cta}</button>
      </form>
      {q && groups.length === 0 && <p className="mt-8 text-muted">{c.none}</p>}
      {groups.map((group) => (
        <section key={group.title} className="mt-8">
          <h2 className="text-xl">{group.title}</h2>
          <ul className="mt-2 space-y-1.5">
            {group.items.map((item) => (
              <li key={item.href}><Link href={`/${locale}${item.href}`} className="link font-medium">{item.text}</Link></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
