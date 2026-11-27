import { CertificateShowcase } from "@/components/certificate-showcase";
import { PHOTOS } from "@/lib/photos";
import { PageHero } from "@/components/page-hero";
import { CalendarBlank, Certificate, Clock, ListChecks, MapPin, Monitor, Percent, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { CtaPair, MobileCtaBar } from "@/components/page-cta";
import { db } from "@/lib/db";
import { formatBdt, formatDate, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { renderMarkdown } from "@/lib/markdown";
import { holdCutoff } from "@/lib/queries";
import { pageMeta } from "@/lib/seo";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

const COPY = {
  en: {
    title: "HR certification exam in Bangladesh",
    desc: "Sit the MYHRCRAFT HR certification exam online or at a centre. Timed, randomised and graded instantly, with a QR-verified certificate on passing.",
    h1: "The MYHRCRAFT certification exam",
    sub: "Timed, randomised and graded instantly. Pass, and you receive a certificate anyone can verify.",
    primary: "Book my exam slot",
    secondary: "Try a practice test",
    questions: "Questions",
    duration: "Time limit",
    pass: "Pass mark",
    fee: "Exam fee",
    minutes: "minutes",
    fairTitle: "How we keep it fair",
    fair: [
      "Questions and answer order are randomised for every candidate",
      "The time limit runs on our server and cannot be paused",
      "Leaving the exam tab is logged for review",
      "Certificates can be checked, reissued and revoked",
    ],
    slotsTitle: "Upcoming exam slots",
    online: "Online",
    centre: "At a centre",
    seats: "Seats left",
    book: "Book this slot",
    full: "Full",
    noSlots: "No slots are open right now. Keep practising, and new dates will appear here.",
    empty: "The certification exam is being finalised. In the meantime, try the Practice Arena.",
    competencies: "Competencies assessed",
  },
  bn: {
    title: "বাংলাদেশে HR সার্টিফিকেশন পরীক্ষা",
    desc: "অনলাইনে বা কেন্দ্রে MYHRCRAFT HR সার্টিফিকেশন পরীক্ষা দিন। সময়সীমাবদ্ধ, এলোমেলো প্রশ্ন ও তাৎক্ষণিক ফল, পাশ করলে QR-যাচাইযোগ্য সনদ।",
    h1: "MYHRCRAFT সার্টিফিকেশন পরীক্ষা",
    sub: "সময়সীমাবদ্ধ, এলোমেলো প্রশ্ন ও তাৎক্ষণিক ফল। পাশ করলে পাবেন এমন সনদ যা যে কেউ যাচাই করতে পারেন।",
    primary: "পরীক্ষার সময় বুক করুন",
    secondary: "একটি অনুশীলন পরীক্ষা দিন",
    questions: "প্রশ্ন",
    duration: "সময়সীমা",
    pass: "পাশ নম্বর",
    fee: "পরীক্ষার ফি",
    minutes: "মিনিট",
    fairTitle: "যেভাবে আমরা ন্যায্যতা রক্ষা করি",
    fair: [
      "প্রত্যেক পরীক্ষার্থীর জন্য প্রশ্ন ও উত্তরের ক্রম এলোমেলো",
      "সময়সীমা আমাদের সার্ভারে চলে এবং থামানো যায় না",
      "পরীক্ষার ট্যাব ছাড়লে পর্যালোচনার জন্য রেকর্ড হয়",
      "সনদ যাচাই, পুনরায় ইস্যু ও প্রত্যাহার করা যায়",
    ],
    slotsTitle: "আসন্ন পরীক্ষার সময়",
    online: "অনলাইন",
    centre: "কেন্দ্রে",
    seats: "বাকি আসন",
    book: "এই সময় বুক করুন",
    full: "পূর্ণ",
    noSlots: "এখন কোনো সময় খোলা নেই। অনুশীলন চালিয়ে যান, নতুন তারিখ এখানে আসবে।",
    empty: "সার্টিফিকেশন পরীক্ষা চূড়ান্ত করা হচ্ছে। এই সময়ে প্র্যাকটিস অ্যারেনা দেখুন।",
    competencies: "মূল্যায়িত দক্ষতা",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/certification-exam", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function CertificationExamPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const [settings, exam] = await Promise.all([
    getSettings(),
    db.exam.findFirst({
      where: { published: true, isChallengeFinal: false },
      include: { sessions: { where: { endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, take: 8 } },
    }),
  ]);
  const practice = { href: "/practice", label: c.secondary, id: "exam_practice" };

  if (!exam) {
    return (
      <PageHero title={c.h1} sub={c.empty} actions={<CtaPair locale={locale} primary={practice} />} />
    );
  }

  const sessions = await Promise.all(
    exam.sessions.map(async (session) => {
      const taken = await db.examBooking.count({
        where: {
          sessionId: session.id,
          OR: [{ status: { in: ["CONFIRMED", "USED"] } }, { status: "PENDING", createdAt: { gte: holdCutoff() } }],
        },
      });
      return { ...session, left: Math.max(0, session.seats - taken) };
    }),
  );
  const facts = [
    { icon: ListChecks, label: c.questions, value: formatNumber(locale, exam.questionCount) },
    { icon: Clock, label: c.duration, value: `${formatNumber(locale, exam.durationMin)} ${c.minutes}` },
    { icon: Percent, label: c.pass, value: `${formatNumber(locale, exam.passPercent)}%` },
    { icon: Certificate, label: c.fee, value: formatBdt(locale, exam.priceBdt) },
  ];

  return (
    <>
      <PageHero
        photo={PHOTOS.cityCentre}
        title={c.h1}
        sub={c.sub}
        actions={<CtaPair locale={locale} primary={{ href: "/certification-exam#slots", label: c.primary, id: "exam_book_slot" }} secondary={practice} />}
      />
      <section className="border-b border-line">
        <dl className="wrap grid grid-cols-2 gap-x-8 md:grid-cols-4">
          {facts.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse justify-end gap-3 py-8">
              <dd className="text-3xl md:text-4xl">{value}</dd>
              <dt className="text-sm text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <CertificateShowcase locale={locale} />

      <section>
        <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-2">
          <div>
            <div className="prose-hr" dangerouslySetInnerHTML={{ __html: renderMarkdown(tr(locale, exam.descriptionEn, exam.descriptionBn)) }} />
            <h2 className="mt-10 text-2xl">{c.competencies}</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {exam.competencies.map((competency) => <li key={competency} className="tag">{competency}</li>)}
            </ul>
          </div>
          <div>
            <h2 className="section-title">{c.fairTitle}</h2>
            <ul className="mt-6 border-b border-line">
              {c.fair.map((item) => (
                <li key={item} className="flex gap-3 border-t border-line py-3">
                  <ShieldCheck size={22} className="mt-0.5 flex-none text-accent" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="slots" className="bg-sunken">
        <div className="wrap section">
        <h2 className="section-title">{c.slotsTitle}</h2>
        {sessions.length === 0 ? (
          <p className="mt-6 bg-bg p-6 text-muted">{c.noSlots}</p>
        ) : (
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {sessions.map((session) => {
              const Icon = session.mode === "ONLINE" ? Monitor : MapPin;
              return (
                <li key={session.id} className="flex flex-wrap items-center justify-between gap-4 bg-bg p-5">
                  <div>
                    <p className="flex items-center gap-2 font-semibold"><CalendarBlank size={18} aria-hidden /> {formatDate(locale, session.startsAt, true)}</p>
                    <p className="mt-1 flex items-center gap-2 text-sm text-muted">
                      <Icon size={16} aria-hidden /> {session.mode === "ONLINE" ? c.online : session.venue ?? c.centre}
                      <span>{c.seats}: {formatNumber(locale, session.left)}</span>
                    </p>
                  </div>
                  {session.left > 0 ? (
                    <a href={`/${locale}/checkout?type=EXAM&id=${exam.id}&session=${session.id}`} className="btn btn-primary btn-sm" data-cta="exam_book_this_slot">{c.book}</a>
                  ) : (
                    <span className="tag tag-warn">{c.full}</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        </div>
      </section>
      <MobileCtaBar locale={locale} settings={settings} primary={{ href: "/certification-exam#slots", label: c.primary, id: "exam_book_slot" }} />
    </>
  );
}
