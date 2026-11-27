import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import Link from "next/link";
import { getDict } from "@/lib/dict";
import { formatBdt, formatDate, formatNumber, tr, type Locale } from "@/lib/i18n";
import { batchPrice } from "@/lib/exam-logic";
import type { publishedCourses, publishedPosts, upcomingBatches } from "@/lib/queries";

type CourseRow = Awaited<ReturnType<typeof publishedCourses>>[number];
type PostRow = Awaited<ReturnType<typeof publishedPosts>>[number];
type BatchRow = Awaited<ReturnType<typeof upcomingBatches>>[number];

export function CourseCard({ locale, course }: { locale: Locale; course: CourseRow }) {
  const d = getDict(locale).common;
  const lessonCount = course.modules.reduce((sum, m) => sum + m._count.lessons, 0);
  return (
    <Link href={`/${locale}/courses/${course.slug}`} className="tile group min-h-[20rem]">
      {course.coverUrl && <Image src={course.coverUrl} alt="" width={640} height={360} className="-mx-5 -mt-5 mb-5 aspect-video w-[calc(100%+2.5rem)] max-w-none object-cover md:-mx-7 md:-mt-7 md:mb-6 md:w-[calc(100%+3.5rem)]" />}
      <h3 className="text-2xl">{tr(locale, course.titleEn, course.titleBn)}</h3>
      <p className="mt-3 line-clamp-3 text-sm text-muted">{tr(locale, course.summaryEn, course.summaryBn)}</p>
      <div className="mt-auto flex items-end justify-between gap-4 pt-10">
        <div>
          <p className="text-xl font-semibold">{formatBdt(locale, course.priceBdt)}</p>
          <p className="meta mt-1">{formatNumber(locale, lessonCount)} {d.lessons}</p>
        </div>
        <ArrowRight size={22} aria-hidden className="flex-none text-accent transition-transform group-hover:translate-x-1" />
      </div>
    </Link>
  );
}

export function BatchCard({ locale, batch }: { locale: Locale; batch: BatchRow }) {
  const d = getDict(locale).common;
  const price = batchPrice(batch.priceBdt, batch.earlyBirdBdt, batch.earlyBirdUntil, new Date());
  return (
    <Link href={`/${locale}/offline-courses/${batch.slug}`} className="tile">
      <p className="meta">{formatDate(locale, batch.startsAt)}</p>
      <h3 className="mt-2 text-xl">{tr(locale, batch.titleEn, batch.titleBn)}</h3>
      <p className="mt-3 text-sm text-muted">{tr(locale, batch.scheduleEn, batch.scheduleBn)}</p>
      <p className="text-sm text-muted">{tr(locale, batch.venueEn, batch.venueBn)}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-8">
        <div>
          {price.isEarlyBird && <p className="text-xs text-accent">{d.earlyBird}</p>}
          <span className="text-xl font-semibold">{formatBdt(locale, price.amount)}</span>
          {price.isEarlyBird && <s className="ms-2 text-sm text-muted">{formatBdt(locale, batch.priceBdt)}</s>}
        </div>
        <span className={`tag ${batch.seatsLeft === 0 ? "tag-warn" : "tag-accent"}`}>
          {batch.seatsLeft === 0 ? d.soldOut : `${d.seatsLeft}: ${formatNumber(locale, batch.seatsLeft)}`}
        </span>
      </div>
    </Link>
  );
}

/** Article list row: date on the left, the words on the right. */
export function PostRowItem({ locale, post }: { locale: Locale; post: PostRow }) {
  return (
    <article>
      <Link href={`/${locale}/blog/${post.slug}`} className="row-link group grid gap-x-8 gap-y-1 px-1 py-5 md:grid-cols-[9rem_1fr] md:px-4">
        <p className="meta pt-1">{post.publishedAt && formatDate(locale, post.publishedAt)}</p>
        <div>
          <h3 className="text-xl group-hover:text-accent">{tr(locale, post.titleEn, post.titleBn)}</h3>
          <p className="mt-1 line-clamp-2 max-w-[70ch] text-[0.9375rem] text-muted">{tr(locale, post.excerptEn, post.excerptBn)}</p>
          {post.author?.name && <p className="mt-2 text-sm text-muted">{post.author.name}</p>}
        </div>
      </Link>
    </article>
  );
}

/** The home page's three latest articles, under a strong top rule. */
export function PostColumn({ locale, post }: { locale: Locale; post: PostRow }) {
  return (
    <Link href={`/${locale}/blog/${post.slug}`} className="group block h-full border-t-2 border-ink pt-4 transition-colors hover:border-pop">
      <p className="meta">{post.publishedAt && formatDate(locale, post.publishedAt)}</p>
      <h3 className="mt-6 text-xl group-hover:text-accent">{tr(locale, post.titleEn, post.titleBn)}</h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted">{tr(locale, post.excerptEn, post.excerptBn)}</p>
    </Link>
  );
}
