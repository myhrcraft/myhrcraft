import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import type { Metadata } from "next";
import { CourseCard } from "@/components/cards";
import { EndCta } from "@/components/page-cta";
import { resolveLocale } from "@/lib/i18n";
import { publishedCourses } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

const COPY = {
  en: {
    title: "Online HR courses in Bangladesh",
    desc: "Online HR courses for professionals in Bangladesh: video lessons, practical assignments, quizzes and live classes, in English and Bangla.",
    h1: "Online HR courses",
    sub: "Video lessons, quizzes and practical assignments, built around Bangladeshi HR work.",
    empty: "New courses are on the way. In the meantime, try the Practice Arena or the 30-Day HR Certification.",
    endTitle: "Not ready for a full course?",
    endBody: "Solve a free HR question today and see where you stand.",
    primary: "Solve today's question",
    secondary: "Try Day 1 free",
  },
  bn: {
    title: "বাংলাদেশে অনলাইন HR কোর্স",
    desc: "বাংলাদেশের পেশাজীবীদের জন্য অনলাইন HR কোর্স: ভিডিও লেসন, ব্যবহারিক অ্যাসাইনমেন্ট, কুইজ ও লাইভ ক্লাস, ইংরেজি ও বাংলায়।",
    h1: "অনলাইন HR কোর্স",
    sub: "ভিডিও লেসন, কুইজ ও ব্যবহারিক অ্যাসাইনমেন্ট, বাংলাদেশের HR কাজের ভিত্তিতে তৈরি।",
    empty: "নতুন কোর্স আসছে। এই সময়ে প্র্যাকটিস অ্যারেনা অথবা ৩০ দিনের HR সার্টিফিকেশন দেখুন।",
    endTitle: "পুরো কোর্সের জন্য প্রস্তুত নন?",
    endBody: "আজই একটি ফ্রি HR প্রশ্ন সমাধান করে দেখুন আপনি কোথায় আছেন।",
    primary: "আজকের প্রশ্ন সমাধান করুন",
    secondary: "প্রথম দিন ফ্রি দেখুন",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/courses", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function CoursesPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, courses] = await Promise.all([getSettings(), publishedCourses()]);
  return (
    <>
      <PageHero photo={PHOTOS.classroom} title={c.h1} sub={c.sub} />
      <section className="wrap section">
        {courses.length === 0 ? (
          <p className="tile h-auto text-muted">{c.empty}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => <li key={course.id}><CourseCard locale={locale} course={course} /></li>)}
          </ul>
        )}
      </section>
      <EndCta
        locale={locale}
        settings={settings}
        heading={c.endTitle}
        body={c.endBody}
        primary={{ href: "/practice", label: c.primary, id: "courses_practice" }}
        secondary={{ href: "/30-day-certification/day-1", label: c.secondary, id: "courses_day1" }}
      />
    </>
  );
}
