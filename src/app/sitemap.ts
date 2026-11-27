import type { MetadataRoute } from "next";
import { SERVICES } from "@/content/services";
import { db } from "@/lib/db";

// Read at request time, because the Docker build has no database.
export const dynamic = "force-dynamic";

const STATIC_PATHS = [
  "",
  "/consultancy",
  "/sme-plans",
  "/book",
  "/health-check",
  "/courses",
  "/offline-courses",
  "/30-day-certification",
  "/30-day-certification/day-1",
  "/practice",
  "/leaderboard",
  "/certification-exam",
  "/blog",
  "/templates",
  "/verify",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/refund",
  "/quality-policy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const entry = (path: string, lastModified?: Date, langs: ("en" | "bn")[] = ["en", "bn"]): MetadataRoute.Sitemap =>
    langs.map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified,
      alternates: langs.length === 2 ? { languages: { en: `${base}/en${path}`, bn: `${base}/bn${path}` } } : undefined,
    }));

  const [courses, batches, posts, questions, templates, authors] = await Promise.all([
    db.course.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    db.batch.findMany({ where: { published: true, endsAt: { gte: new Date() } }, select: { slug: true } }),
    db.post.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true, bodyEn: true, bodyBn: true } }),
    db.question.findMany({ where: { status: "PUBLISHED", isPublicPage: true, pool: { in: ["PRACTICE", "BOTH"] } }, select: { slug: true, updatedAt: true } }),
    db.templateDoc.findMany({ where: { published: true }, select: { slug: true } }),
    db.user.findMany({ where: { role: { in: ["TRAINER", "ADMIN"] }, handle: { not: null }, posts: { some: { status: "PUBLISHED" } } }, select: { handle: true } }),
  ]);

  return [
    ...STATIC_PATHS.flatMap((path) => entry(path)),
    ...SERVICES.flatMap((service) => entry(`/consultancy/${service.slug}`)),
    ...courses.flatMap((course) => entry(`/courses/${course.slug}`, course.updatedAt)),
    ...batches.flatMap((batch) => entry(`/offline-courses/${batch.slug}`)),
    ...posts.flatMap((post) => {
      const langs: ("en" | "bn")[] = [...(post.bodyEn ? (["en"] as const) : []), ...(post.bodyBn ? (["bn"] as const) : [])];
      return entry(`/blog/${post.slug}`, post.updatedAt, langs);
    }),
    ...questions.flatMap((question) => entry(`/practice/${question.slug}`, question.updatedAt)),
    ...templates.flatMap((template) => entry(`/templates/${template.slug}`)),
    ...authors.flatMap((author) => entry(`/authors/${author.handle}`)),
  ];
}
