import { CertificateShowcase } from "@/components/certificate-showcase";
import { FounderTeaser } from "@/components/founder";
import { ArrowRight, Books, Buildings, Coins, GraduationCap, QrCode, Scales, SealCheck, Target, TreeStructure } from "@phosphor-icons/react/dist/ssr";
import { ArcCarousel } from "@/components/arc-carousel";
import { getDict } from "@/lib/dict";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BatchCard, CourseCard, PostColumn } from "@/components/cards";
import { ChipBoard } from "@/components/chip-board";
import { CtaPair, EndCta } from "@/components/page-cta";
import { HeroSplit, PhotoBand, PhotoFill } from "@/components/page-hero";
import { PHOTOS } from "@/lib/photos";
import { QuestionCard } from "@/components/question-card";
import { VerifyForm } from "@/components/verify-form";
import { SERVICES } from "@/content/services";
import { formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { publishedCourses, publishedPosts, todaysQuestion, trustContent, upcomingBatches, type QuestionOption } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 300;

const COPY = {
  en: {
    metaTitle: "HR consultancy and certified HR training in Bangladesh",
    metaDesc: "MYHRCRAFT helps Bangladeshi companies build sound HR and trains HR professionals with verifiable certification, in English and Bangla.",
    h1: ["Build HR that ", "holds up", ". Train the people who run it."],
    heroNote: "Led by an HR head with 20+ years at Bata, Walton and Lotto",
    heroNoteLink: "Meet the founder",
    sub: "HR consultancy for Bangladeshi companies, and certified training for HR professionals, in English and Bangla.",
    primary: "Book a free HR check",
    secondary: "Explore courses",
    reassure: "Free, 30 minutes, no obligation",
        bandTitle: "Made for how Bangladeshi companies work",
    bandBody: "Consulting and training built around local labour law and everyday HR practice, in English and Bangla.",
    doorsTitle: "Where do you want to start?",
    doorsBody: "Three ways in, one team behind them.",
    verifyDoor: { title: "Verify a certificate", body: "Check any ID in seconds.", href: "/verify" },
    doors: [
      { title: "Companies", body: "Policies, salary structures, performance systems and Labour Act audits, delivered as fixed-fee projects.", link: "See consultancy services", href: "/consultancy" },
      { title: "SMEs", body: "An outsourced HR team on a monthly plan, priced by headcount.", link: "See monthly HR plans", href: "/sme-plans" },
      { title: "HR professionals", body: "Courses, a free Practice Arena and certificates that employers can verify.", link: "Start learning", href: "/courses" },
    ],
    servicesTitle: "Five ways we fix HR in your company",
    servicesBody: "Each project has a fixed fee, an agreed scope and a named consultant.",
    allServices: "All consultancy services",
    carousel: { label: "Consultancy services", prev: "Previous service", next: "Next service", markers: "Choose a service", of: (n: string, m: string) => `${n} of ${m}`, go: (t: string) => `Go to ${t}` },
    thirtyTitle: "One chip a day. A certificate on day 30.",
    thirtyBody: "A 10-15 minute lesson and one real HR task each day, weekly quizzes, a graded capstone and a timed final exam.",
    thirtyPrimary: "Start my 30 days",
    thirtySecondary: "Try Day 1 free",
    practiceTitle: "Try today's HR question",
    practiceBody: "Solve real HR cases, earn points and climb the leaderboard. It costs nothing.",
    practiceMore: "See the leaderboard",
    verifyTitle: "A certificate anyone can check",
    verifyBody: "Every MYHRCRAFT certificate has a unique ID and QR code. Employers see the holder's name, course, competencies and date, and whether it is still valid.",
    coursesTitle: "Online courses",
    batchesTitle: "Upcoming classroom batches",
    allBatches: "All batches",
    allCourses: "All courses",
    blogTitle: "Latest from the blog",
    allPosts: "All articles",
    statsTitle: "MYHRCRAFT in numbers",
    founderTitle: "Founder & CEO",
    testimonialsTitle: "What clients and learners say",
    endTitle: "Find out where your HR stands",
    endBody: "In 30 minutes we look at your biggest HR risks and tell you what to fix first, whether or not you hire us.",
  },
  bn: {
    metaTitle: "বাংলাদেশে HR কনসালটেন্সি ও সনদসহ HR প্রশিক্ষণ",
    metaDesc: "MYHRCRAFT বাংলাদেশি প্রতিষ্ঠানকে মজবুত HR গড়তে সহায়তা করে এবং HR পেশাজীবীদের যাচাইযোগ্য সনদসহ প্রশিক্ষণ দেয়, ইংরেজি ও বাংলায়।",
    h1: ["এমন HR গড়ুন যা ", "টিকে থাকে", "। যাঁরা চালান, তাঁদের প্রশিক্ষণ দিন।"],
    heroNote: "বাটা, ওয়ালটন ও লোটোতে ২০ বছরের বেশি HR নেতৃত্বের অভিজ্ঞতায় পরিচালিত",
    heroNoteLink: "প্রতিষ্ঠাতাকে জানুন",
    sub: "বাংলাদেশি প্রতিষ্ঠানের জন্য HR কনসালটেন্সি, এবং HR পেশাজীবীদের জন্য সনদসহ প্রশিক্ষণ, ইংরেজি ও বাংলায়।",
    primary: "ফ্রি HR চেক বুক করুন",
    secondary: "কোর্সগুলো দেখুন",
    reassure: "ফ্রি, ৩০ মিনিট, কোনো বাধ্যবাধকতা নেই",
        bandTitle: "বাংলাদেশি প্রতিষ্ঠান যেভাবে কাজ করে, সেভাবেই তৈরি",
    bandBody: "স্থানীয় শ্রম আইন ও দৈনন্দিন HR চর্চার ভিত্তিতে তৈরি পরামর্শ ও প্রশিক্ষণ, ইংরেজি ও বাংলায়।",
    doorsTitle: "কোথা থেকে শুরু করতে চান?",
    doorsBody: "শুরুর তিনটি পথ, পেছনে একই দল।",
    verifyDoor: { title: "সনদ যাচাই করুন", body: "যেকোনো আইডি কয়েক সেকেন্ডে দেখুন।", href: "/verify" },
    doors: [
      { title: "প্রতিষ্ঠান", body: "নীতিমালা, বেতন কাঠামো, পারফরম্যান্স ব্যবস্থা ও শ্রম আইন অডিট, নির্ধারিত ফি-র প্রকল্প হিসেবে।", link: "কনসালটেন্সি সেবা দেখুন", href: "/consultancy" },
      { title: "SME", body: "মাসিক প্ল্যানে আউটসোর্সড HR টিম, কর্মীসংখ্যা অনুযায়ী মূল্য।", link: "মাসিক HR প্ল্যান দেখুন", href: "/sme-plans" },
      { title: "HR পেশাজীবী", body: "কোর্স, ফ্রি প্র্যাকটিস অ্যারেনা এবং নিয়োগকর্তা যাচাই করতে পারেন এমন সনদ।", link: "শেখা শুরু করুন", href: "/courses" },
    ],
    servicesTitle: "আপনার প্রতিষ্ঠানের HR ঠিক করার পাঁচটি উপায়",
    servicesBody: "প্রতিটি প্রকল্পে থাকে নির্ধারিত ফি, সম্মত কাজের পরিধি এবং নির্দিষ্ট পরামর্শক।",
    allServices: "সব কনসালটেন্সি সেবা",
    carousel: { label: "কনসালটেন্সি সেবা", prev: "আগের সেবা", next: "পরের সেবা", markers: "একটি সেবা বেছে নিন", of: (n: string, m: string) => `${m}টির মধ্যে ${n}`, go: (t: string) => `${t} দেখুন` },
    thirtyTitle: "দিনে একটি চিপ। ৩০তম দিনে সনদ।",
    thirtyBody: "প্রতিদিন ১০-১৫ মিনিটের লেসন ও একটি বাস্তব HR কাজ, সাপ্তাহিক কুইজ, মূল্যায়িত ক্যাপস্টোন এবং সময়সীমাবদ্ধ চূড়ান্ত পরীক্ষা।",
    thirtyPrimary: "৩০ দিন শুরু করুন",
    thirtySecondary: "প্রথম দিন ফ্রি দেখুন",
    practiceTitle: "আজকের HR প্রশ্নটি সমাধান করুন",
    practiceBody: "বাস্তব HR কেস সমাধান করুন, পয়েন্ট জিতুন, লিডারবোর্ডে উঠুন। কোনো খরচ নেই।",
    practiceMore: "লিডারবোর্ড দেখুন",
    verifyTitle: "যে কেউ যাচাই করতে পারেন এমন সনদ",
    verifyBody: "প্রতিটি MYHRCRAFT সনদে আলাদা আইডি ও QR কোড থাকে। নিয়োগকর্তা দেখতে পান সনদধারীর নাম, কোর্স, দক্ষতা, তারিখ এবং সনদটি এখনো বৈধ কি না।",
    coursesTitle: "অনলাইন কোর্স",
    batchesTitle: "আসন্ন ক্লাসরুম ব্যাচ",
    allBatches: "সব ব্যাচ",
    allCourses: "সব কোর্স",
    blogTitle: "ব্লগের সর্বশেষ লেখা",
    allPosts: "সব লেখা",
    statsTitle: "সংখ্যায় MYHRCRAFT",
    founderTitle: "প্রতিষ্ঠাতা ও প্রধান নির্বাহী",
    testimonialsTitle: "ক্লায়েন্ট ও শিক্ষার্থীরা যা বলেন",
    endTitle: "আপনার HR কোথায় দাঁড়িয়ে আছে জানুন",
    endBody: "৩০ মিনিটে আমরা আপনার সবচেয়ে বড় HR ঝুঁকিগুলো দেখি এবং আগে কী ঠিক করতে হবে তা জানাই, আমাদের নিয়োগ করুন বা না করুন।",
  },
};

const SERVICE_ICONS = { book: Books, tree: TreeStructure, coins: Coins, target: Target, scales: Scales };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  return pageMeta({ locale, path: "", title: c.metaTitle, description: c.metaDesc });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, courses, batches, posts, question, trust] = await Promise.all([
    getSettings(),
    publishedCourses(3),
    upcomingBatches(2),
    publishedPosts(3),
    todaysQuestion(),
    trustContent(),
  ]);
  const primary = { href: "/book", label: c.primary, id: "home_book_check" };

  return (
    <>
      <HeroSplit
        title={<>{c.h1[0]}<span className="pop-mark">{c.h1[1]}</span>{c.h1[2]}</>}
        sub={c.sub}
        actions={<CtaPair locale={locale} primary={primary} secondary={{ href: "/courses", label: c.secondary, id: "home_explore_courses" }} reassurance={c.reassure} />}
        visual={
          <div className="relative min-h-80 flex-1 lg:min-h-[36rem]">
            <PhotoFill photo={PHOTOS.teamTable} sizes="(min-width: 1024px) 45vw, 100vw" lead />
            <Link
              href={`/${locale}/about#founder`}
              data-cta="home_hero_founder"
              className="group absolute inset-x-3 bottom-3 flex items-center gap-4 rounded-card bg-pop p-4 text-[#0d1a13] transition-transform hover:-translate-y-0.5 sm:inset-x-auto sm:start-4 sm:bottom-4 sm:max-w-sm"
            >
              <SealCheck size={32} weight="fill" aria-hidden className="flex-none" />
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-semibold leading-snug">{c.heroNote}</span>
                <span className="mt-1 inline-flex items-center gap-1.5 text-sm">
                  {c.heroNoteLink}
                  <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </div>
        }
      />

      {trust.logos.length > 0 && (
        <section aria-label="Clients" className="border-y border-line">
          <ul className="wrap flex flex-wrap items-center gap-x-12 gap-y-6 py-8">
            {trust.logos.map((logo) => (
              <li key={logo.id}>
                <Image src={logo.imageUrl} alt={logo.name} width={120} height={40} className="h-9 w-auto object-contain" unoptimized={logo.imageUrl.endsWith(".svg")} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Asymmetric bento: four cells for four ways in, each with its own surface. */}
      <section aria-labelledby="doors-title" className="wrap section">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 id="doors-title" className="section-title max-w-xl">{c.doorsTitle}</h2>
          <p className="text-muted">{c.doorsBody}</p>
        </div>
        <ul className="bento mt-10">
          <li className="sm:col-span-2 lg:col-span-3 lg:row-span-2">
            <Link href={`/${locale}${c.doors[0].href}`} data-cta="home_door_0" className="tile group relative isolate min-h-[26rem] justify-end border-0 text-[#eef4f0]">
              <PhotoFill photo={PHOTOS.teamDiscussion} sizes="(min-width: 1024px) 45vw, 100vw" className="-z-20 transition-transform duration-500 group-hover:scale-[1.03]" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-forest via-forest/70 to-forest/5" />
              <h3 className="mt-auto text-3xl md:text-4xl">{c.doors[0].title}</h3>
              <p className="mt-3 max-w-md text-[#c9d6ce]">{c.doors[0].body}</p>
              <span className="tile-arrow mt-0! pt-6! text-pop">{c.doors[0].link}<ArrowRight size={20} aria-hidden /></span>
            </Link>
          </li>
          <li className="sm:col-span-2 lg:col-span-3">
            <Link href={`/${locale}${c.doors[1].href}`} data-cta="home_door_1" className="tile tile-action group">
              <Buildings size={36} aria-hidden />
              <h3 className="mt-6 text-2xl md:text-3xl">{c.doors[1].title}</h3>
              <p className="mt-2 max-w-md text-[0.9375rem] text-muted">{c.doors[1].body}</p>
              <span className="tile-arrow pt-6!">{c.doors[1].link}<ArrowRight size={20} aria-hidden /></span>
            </Link>
          </li>
          <li className="lg:col-span-2">
            <Link href={`/${locale}${c.doors[2].href}`} data-cta="home_door_2" className="tile tile-sunken group">
              <GraduationCap size={36} aria-hidden className="text-accent" />
              <h3 className="mt-6 text-2xl">{c.doors[2].title}</h3>
              <p className="mt-2 text-[0.9375rem] text-muted">{c.doors[2].body}</p>
              <span className="tile-arrow pt-6!">{c.doors[2].link}<ArrowRight size={20} aria-hidden /></span>
            </Link>
          </li>
          <li className="lg:col-span-1">
            <Link href={`/${locale}${c.verifyDoor.href}`} data-cta="home_door_verify" className="tile tile-forest group">
              <QrCode size={36} aria-hidden className="text-pop" />
              <h3 className="mt-6 text-xl">{c.verifyDoor.title}</h3>
              <p className="mt-2 text-sm text-muted">{c.verifyDoor.body}</p>
              <span className="tile-arrow pt-6!" aria-hidden><ArrowRight size={20} /></span>
            </Link>
          </li>
        </ul>
      </section>

      {trust.stats.length > 0 && (
        <section aria-label={c.statsTitle} className="wrap pb-16">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-8 border-t border-line pt-6 md:grid-cols-4">
            {trust.stats.map((stat) => (
              <div key={stat.id} className="flex flex-col">
                <dt className="order-2 mt-1 text-sm text-muted">{tr(locale, stat.labelEn, stat.labelBn)}</dt>
                <dd className="order-1 text-5xl font-semibold tracking-tight">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="section border-t border-line bg-sunken">
        <ArcCarousel
          label={c.carousel.label}
          prevLabel={c.carousel.prev}
          nextLabel={c.carousel.next}
          markersLabel={c.carousel.markers}
          slideLabels={SERVICES.map((_, index) => c.carousel.of(formatNumber(locale, index + 1), formatNumber(locale, SERVICES.length)))}
          markerLabels={SERVICES.map((service) => c.carousel.go(service.title[locale]))}
          start={Math.floor(SERVICES.length / 2)}
          heading={
            <>
              <h2 className="section-title max-w-2xl">{c.servicesTitle}</h2>
              <p className="mt-4 max-w-[46ch] text-muted">{c.servicesBody}</p>
              <Link href={`/${locale}/consultancy`} className="link mt-4 inline-block">{c.allServices}</Link>
            </>
          }
        >
          {SERVICES.map((service, index) => {
            const Icon = SERVICE_ICONS[service.icon];
            const surface = ["", "tile-forest", "tile-action", "tile-forest", ""][index % 5];
            return (
              <Link key={service.slug} href={`/${locale}/consultancy/${service.slug}`} data-cta={`home_service_${service.slug}`} className={`tile group min-h-[24rem] ${surface}`}>
                <span className="flex items-start justify-between">
                  <Icon size={40} aria-hidden className={surface === "tile-action" ? "" : "text-accent"} />
                  <span className="meta text-muted">{formatNumber(locale, index + 1).padStart(2, formatNumber(locale, 0))}</span>
                </span>
                <h3 className="mt-10 text-2xl md:text-[1.75rem]">{service.title[locale]}</h3>
                <p className="mt-3 text-[0.9375rem] text-muted">{service.summary[locale]}</p>
                <span className="tile-arrow">{getDict(locale).common.learnMore}<ArrowRight size={20} aria-hidden /></span>
              </Link>
            );
          })}
        </ArcCarousel>
      </div>

      <FounderTeaser locale={locale} title={c.founderTitle} />

      <PhotoBand photo={PHOTOS.skyline} title={c.bandTitle} body={c.bandBody} />

      <CertificateShowcase locale={locale} />

      <section className="border-t border-line">
        <div className="wrap section">
          <div className="grid gap-x-8 gap-y-6 lg:grid-cols-16 lg:items-end">
            <div className="lg:col-span-10">
              <h2 className="section-title">{c.thirtyTitle}</h2>
              <p className="lede mt-4">{c.thirtyBody}</p>
            </div>
            <div className="lg:col-span-6 lg:justify-self-end">
              <CtaPair
                locale={locale}
                primary={{ href: "/30-day-certification", label: c.thirtyPrimary, id: "home_30_day" }}
                secondary={{ href: "/30-day-certification/day-1", label: c.thirtySecondary, id: "home_30_day_preview" }}
              />
            </div>
          </div>
          <div className="mt-10 max-md:hidden">
            <ChipBoard locale={locale} />
          </div>
        </div>
      </section>

      {question && (
        <section className="bg-sunken">
          <div className="wrap section grid gap-x-8 gap-y-8 lg:grid-cols-16">
            <div className="lg:col-span-6">
              <h2 className="section-title">{c.practiceTitle}</h2>
              <p className="mt-4 max-w-[42ch] text-muted">{c.practiceBody}</p>
              <Link href={`/${locale}/leaderboard`} className="link mt-4 inline-block" data-cta="home_leaderboard">{c.practiceMore}</Link>
            </div>
            <div className="rounded-card border border-line bg-surface p-5 md:p-8 lg:col-span-10">
              <QuestionCard
                locale={locale}
                slug={question.slug}
                stem={tr(locale, question.stemEn, question.stemBn)}
                options={(question.options as unknown as QuestionOption[]).map((option) => option[locale] || option.en)}
              />
            </div>
          </div>
        </section>
      )}

      {trust.testimonials.length > 0 && (
        <section className="wrap section">
          <h2 className="section-title">{c.testimonialsTitle}</h2>
          {/* Asymmetric: the first quote leads at twice the size, the rest stack beside it. */}
          <ul className="mt-8 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {trust.testimonials.map((item, index) => (
              <li key={item.id} className={index === 0 ? "md:col-span-2 lg:row-span-2" : ""}>
                <blockquote className={`tile tile-hover ${index === 0 ? "tile-forest" : ""}`}>
                  <p className={index === 0 ? "text-2xl font-medium leading-snug tracking-tight md:text-4xl" : "text-lg"}>“{tr(locale, item.quoteEn, item.quoteBn)}”</p>
                  <footer className="mt-auto pt-8 text-sm">
                    <span className="font-semibold">{item.name}</span>
                    <span className="block text-muted">{item.role}{item.company ? `, ${item.company}` : ""}</span>
                  </footer>
                </blockquote>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(courses.length > 0 || batches.length > 0) && (
        <section className="wrap section">
          {courses.length > 0 && (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="section-title">{c.coursesTitle}</h2>
                <Link href={`/${locale}/courses`} className="link">{c.allCourses}</Link>
              </div>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((course) => <li key={course.id}><CourseCard locale={locale} course={course} /></li>)}
              </ul>
            </>
          )}
          {batches.length > 0 && (
            <div className={courses.length > 0 ? "mt-16" : ""}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-2xl md:text-3xl">{c.batchesTitle}</h2>
                <Link href={`/${locale}/offline-courses`} className="link">{c.allBatches}</Link>
              </div>
              <ul className="mt-6 grid gap-3 md:grid-cols-2">
                {batches.map((batch) => <li key={batch.id}><BatchCard locale={locale} batch={batch} /></li>)}
              </ul>
            </div>
          )}
        </section>
      )}

      <section className="border-t border-line">
        <div className="wrap section grid items-center gap-x-8 gap-y-8 lg:grid-cols-16">
          <div className="lg:col-span-8">
            <h2 className="section-title">{c.verifyTitle}</h2>
            <p className="mt-4 max-w-[52ch] text-muted">{c.verifyBody}</p>
          </div>
          <div className="lg:col-span-8">
            <VerifyForm locale={locale} />
          </div>
        </div>
      </section>

      {posts.length > 0 && (
        <section className="wrap pb-16 md:pb-20">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="section-title">{c.blogTitle}</h2>
            <Link href={`/${locale}/blog`} className="link">{c.allPosts}</Link>
          </div>
          <ul className="mt-8 grid gap-x-8 gap-y-8 md:grid-cols-3">
            {posts.map((post) => <li key={post.id}><PostColumn locale={locale} post={post} /></li>)}
          </ul>
        </section>
      )}

      <EndCta
        locale={locale}
        settings={settings}
        heading={c.endTitle}
        body={c.endBody}
        primary={primary}
        reassurance={c.reassure}
      />
    </>
  );
}
