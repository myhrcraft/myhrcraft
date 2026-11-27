import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostRowItem } from "@/components/cards";
import { db } from "@/lib/db";
import { resolveLocale, tr } from "@/lib/i18n";
import { JsonLd, pageMeta, siteUrl } from "@/lib/seo";

export const revalidate = 3600;

type Params = Promise<{ locale: string; handle: string }>;

async function load(handle: string) {
  return db.user.findFirst({
    where: { handle, role: { in: ["TRAINER", "ADMIN"] } },
    include: {
      posts: {
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        include: { author: { select: { name: true, handle: true } } },
      },
    },
  });
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { handle } = await params;
  const author = await load(handle);
  if (!author) return {};
  return pageMeta({ locale, path: `/authors/${handle}`, title: author.name, description: tr(locale, author.bioEn, author.bioBn) || tr(locale, author.titleEn, author.titleBn) || author.name });
}

export default async function AuthorPage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { handle } = await params;
  const author = await load(handle);
  if (!author) notFound();
  const heading = locale === "bn" ? "লেখা" : "Articles";
  return (
    <div className="wrap section narrow">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: author.name,
          jobTitle: tr(locale, author.titleEn, author.titleBn),
          url: `${siteUrl()}/${locale}/authors/${handle}`,
          worksFor: { "@type": "Organization", name: "MYHRCRAFT" },
        }}
      />
      <h1 className="text-4xl md:text-5xl">{author.name}</h1>
      <p className="mt-2 font-medium text-accent">{tr(locale, author.titleEn, author.titleBn)}</p>
      <p className="lede mt-4">{tr(locale, author.bioEn, author.bioBn)}</p>
      {author.posts.length > 0 && (
        <>
          <h2 className="mt-12 text-2xl md:text-3xl">{heading}</h2>
          <div className="mt-2 divide-y divide-line">
            {author.posts.map((post) => <PostRowItem key={post.id} locale={locale} post={post} />)}
          </div>
        </>
      )}
    </div>
  );
}
