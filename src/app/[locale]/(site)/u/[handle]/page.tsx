import { Medal, SealCheck } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate, formatNumber, resolveLocale } from "@/lib/i18n";
import { BADGES, type BadgeKey } from "@/lib/points";
import { pageMeta } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string; handle: string }>;

const COPY = {
  en: { points: "Points", badges: "Badges", certs: "Certificates", none: "No badges yet.", noCerts: "No certificates yet.", verify: "Verify", title: "HR learner on MYHRCRAFT" },
  bn: { points: "পয়েন্ট", badges: "ব্যাজ", certs: "সনদ", none: "এখনো কোনো ব্যাজ নেই।", noCerts: "এখনো কোনো সনদ নেই।", verify: "যাচাই করুন", title: "MYHRCRAFT-এ HR শিক্ষার্থী" },
};

async function load(handle: string) {
  return db.user.findFirst({
    where: { handle, isPublicProfile: true },
    select: {
      id: true,
      name: true,
      company: true,
      badges: { orderBy: { awardedAt: "asc" } },
      certificates: { where: { revokedAt: null }, orderBy: { issuedAt: "desc" } },
    },
  });
}

// Profiles are opt-in, and they stay out of search results to protect learners.
export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { handle } = await params;
  const user = await load(handle);
  if (!user) return {};
  return pageMeta({ locale, path: `/u/${handle}`, title: user.name, description: COPY[locale].title, noindex: true });
}

export default async function ProfilePage({ params }: { params: Params }) {
  const locale = await resolveLocale(params);
  const { handle } = await params;
  const user = await load(handle);
  if (!user) notFound();
  const c = COPY[locale];
  const total = await db.pointEvent.aggregate({ where: { userId: user.id }, _sum: { points: true } });
  return (
    <div className="wrap section narrow">
      <h1 className="text-4xl md:text-5xl">{user.name}</h1>
      {user.company && <p className="mt-2 text-muted">{user.company}</p>}
      <p className="mt-6 text-5xl text-accent">{formatNumber(locale, total._sum.points ?? 0)}</p>
      <p className="text-sm text-muted">{c.points}</p>

      <h2 className="mt-10 text-2xl">{c.badges}</h2>
      {user.badges.length === 0 ? (
        <p className="mt-2 text-muted">{c.none}</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {user.badges.map((badge) => (
            <li key={badge.id} className="tag tag-accent min-h-9 px-3">
              <Medal size={16} aria-hidden /> {BADGES[badge.badge as BadgeKey]?.[locale] ?? badge.badge}
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-2xl">{c.certs}</h2>
      {user.certificates.length === 0 ? (
        <p className="mt-2 text-muted">{c.noCerts}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {user.certificates.map((certificate) => (
            <li key={certificate.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <span>
                <span className="flex items-center gap-2 font-semibold"><SealCheck size={20} className="text-accent" aria-hidden /> {certificate.title}</span>
                <span className="text-sm text-muted">{formatDate(locale, certificate.issuedAt)}</span>
              </span>
              <Link href={`/${locale}/verify/${certificate.code}`} className="link text-sm">{c.verify}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
