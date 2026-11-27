import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewsletterForm } from "@/components/forms/newsletter-form";
import { MobileCtaBar } from "@/components/page-cta";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { formatDate, resolveLocale, tr, type Locale } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { BLOG_CATEGORIES } from "@/lib/queries";
import { breadcrumbLd, JsonLd, pageMeta, siteUrl } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 600;

type Params = Promise<{ locale: string; slug: string }>;

const CTA_BOXES: Record<string, Record<Locale, { title: string; body: string; label: string; href: string }>> = {
  COURSE: {
    en: { title: "Build this skill properly", body: "Our online courses turn this topic into practice, with assignments a trainer reviews.", label: "Explore courses", href: "/courses" },
    bn: { title: "এই দক্ষতা ভালোভাবে গড়ে তুলুন", body: "আমাদের অনলাইন কোর্সে এই বিষয়টি অনুশীলনে রূপ নেয়, প্রশিক্ষকের পর্যালোচনাসহ অ্যাসাইনমেন্ট থাকে।", label: "কোর্সগুলো দেখুন", href: "/courses" },
  },
  PRACTICE: {
    en: { title: "Test what you just read", body: "Solve today's HR question in the Practice Arena. It is free.", label: "Solve today's question", href: "/practice" },
    bn: { title: "যা পড়লেন তা যাচাই করুন", body: "প্র্যাকটিস অ্যারেনায় আজকের HR প্রশ্নটি সমাধান করুন। এটি ফ্রি।", label: "আজকের প্রশ্ন সমাধান করুন", href: "/practice" },
  },
  CONSULTANCY: {
    en: { title: "Want this checked in your company?", body: "In a free 30-minute HR check, we look at your situation and tell you what to fix first.", label: "Book a free HR check", href: "/book" },
    bn: { title: "আপনার প্রতিষ্ঠানে এটি যাচাই করতে চান?", body: "৩০ মিনিটের ফ্রি HR চেকে আমরা আপনার পরিস্থিতি দেখে জানাই আগে কী ঠিক করতে হবে।", label: "ফ্রি HR চেক বুক করুন", href: "/book" },
  },
};

async function load(slug: string) {
  return db.post.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { author: { select: { name: true, handle: true, titleEn: true, titleBn: true, bioEn: true, bioBn: true } } },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const post = await load(slug);
  if (!post) return {};
  const bilingual = Boolean(post.bodyEn && post.bodyBn);
  return pageMeta({
    locale,
    path: `/blog/${slug}`,
    title: tr(locale, post.titleEn, post.titleBn),
    description: tr(locale, post.excerptEn, post.excerptBn),
    bilingual,
    image: post.coverUrl,
    type: "article",
  });
}

export default async function PostPage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const post = await load(slug);
  const body = post && (locale === "bn" ? post.bodyBn : post.bodyEn);
  if (!post || !body) notFound();
  const dict = getDict(locale);
  const settings = await getSettings();
  const title = locale === "bn" ? post.titleBn : post.titleEn;
  const box = (CTA_BOXES[post.ctaKind] ?? CTA_BOXES.CONSULTANCY)[locale];
  const wasUpdated = post.publishedAt && post.updatedAt.getTime() - post.publishedAt.getTime() > 86_400_000;

  return (
    <article className="wrap section">
      <JsonLd
        data={[
          breadcrumbLd(locale, [{ name: dict.common.home, path: "" }, { name: dict.nav.blog, path: "/blog" }, { name: title, path: `/blog/${slug}` }]),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: title,
            description: tr(locale, post.excerptEn, post.excerptBn),
            inLanguage: locale,
            datePublished: post.publishedAt?.toISOString(),
            dateModified: post.updatedAt.toISOString(),
            mainEntityOfPage: `${siteUrl()}/${locale}/blog/${slug}`,
            ...(post.coverUrl ? { image: post.coverUrl } : {}),
            author: post.author ? { "@type": "Person", name: post.author.name, ...(post.author.handle ? { url: `${siteUrl()}/${locale}/authors/${post.author.handle}` } : {}) } : { "@type": "Organization", name: "MYHRCRAFT" },
            publisher: { "@type": "Organization", name: "MYHRCRAFT", logo: { "@type": "ImageObject", url: `${siteUrl()}/icon.svg` } },
          },
        ]}
      />
      <header className="max-w-3xl">
        <Link href={`/${locale}/blog?category=${post.category}`} className="tag tag-accent">{BLOG_CATEGORIES[post.category]?.[locale] ?? post.category}</Link>
        <h1 className="section-title mt-5">{title}</h1>
        <p className="mt-4 text-sm text-muted">
          {post.author && (post.author.handle ? <Link className="font-semibold text-ink hover:text-accent" href={`/${locale}/authors/${post.author.handle}`}>{post.author.name}</Link> : <span className="font-semibold text-ink">{post.author.name}</span>)}
          {post.author && post.publishedAt ? " · " : ""}
          {post.publishedAt && `${dict.common.publishedOn} ${formatDate(locale, post.publishedAt)}`}
          {wasUpdated && <span className="block">{dict.common.updatedOn} {formatDate(locale, post.updatedAt)}</span>}
        </p>
      </header>
      {post.coverUrl && <Image src={post.coverUrl} alt="" width={1200} height={630} priority className="mt-8 w-full max-w-3xl" />}
      <div className="prose-hr mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(body) }} />

      <aside className="theme-dark mt-12 max-w-[68ch] p-6 md:p-8">
        <h2 className="text-2xl">{box.title}</h2>
        <p className="mt-2 text-muted">{box.body}</p>
        <Link href={`/${locale}${box.href}`} data-cta={`post_box_${post.ctaKind.toLowerCase()}`} className="btn btn-primary mt-5">
          {box.label}
        </Link>
      </aside>

      <div className="mt-8 max-w-[70ch]">
        <p className="font-semibold">{dict.footer.newsletterTitle}</p>
        <p className="mb-3 text-sm text-muted">{dict.footer.newsletterBody}</p>
        <NewsletterForm locale={locale} source={`post:${slug}`} label={dict.footer.email} cta={dict.footer.newsletterCta} done={dict.footer.newsletterDone} />
      </div>

      {post.author && (
        <div className="mt-10 max-w-[70ch] border-t border-line pt-6">
          <p className="font-semibold">{post.author.name}</p>
          <p className="text-sm text-muted">{tr(locale, post.author.titleEn, post.author.titleBn)}</p>
          <p className="mt-2 text-[0.9375rem]">{tr(locale, post.author.bioEn, post.author.bioBn)}</p>
        </div>
      )}
      <MobileCtaBar locale={locale} settings={settings} primary={{ href: box.href, label: box.label, id: `post_sticky_${post.ctaKind.toLowerCase()}` }} />
    </article>
  );
}
