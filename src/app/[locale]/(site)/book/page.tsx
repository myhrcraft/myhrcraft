import { PhotoFill } from "@/components/page-hero";
import { PHOTOS } from "@/lib/photos";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { BookingFields } from "@/components/forms/booking-fields";
import { LeadForm } from "@/components/forms/lead-form";
import { db } from "@/lib/db";
import { getDict } from "@/lib/dict";
import { dhakaDay, formatDate, resolveLocale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

// Slots change as people book, so this page checks availability often.
export const revalidate = 30;

const COPY = {
  en: {
    title: "Book a free HR check",
    desc: "A free 30-minute call about your HR needs. Choose a time that suits you. No obligation.",
    h1: "Book a free HR check",
    sub: "A 30-minute call with a consultant about your biggest HR risks.",
    points: ["We ask about your people, policies and pain points", "You get a straight view of what to fix first", "No sales pressure and no obligation"],
    slotTitle: "Choose a time (Bangladesh time)",
    noSlots: "No times are open right now. Send your details and we will call you to arrange one.",
    submit: "Book a free HR check",
    reassure: "Free, 30 minutes, no obligation",
    done: "Your HR check is booked.",
    doneBody: "We will call you at the chosen time. If you gave an email address, a confirmation is on its way.",
  },
  bn: {
    title: "ফ্রি HR চেক বুক করুন",
    desc: "আপনার HR প্রয়োজন নিয়ে ৩০ মিনিটের ফ্রি আলোচনা। সুবিধামতো সময় বেছে নিন। কোনো বাধ্যবাধকতা নেই।",
    h1: "ফ্রি HR চেক বুক করুন",
    sub: "আপনার সবচেয়ে বড় HR ঝুঁকি নিয়ে একজন পরামর্শকের সঙ্গে ৩০ মিনিটের আলোচনা।",
    points: ["আমরা আপনার কর্মী, নীতি ও সমস্যা নিয়ে জানতে চাই", "আগে কী ঠিক করতে হবে তার স্পষ্ট ধারণা পান", "বিক্রির চাপ নেই, কোনো বাধ্যবাধকতাও নেই"],
    slotTitle: "সময় বেছে নিন (বাংলাদেশ সময়)",
    noSlots: "এখন কোনো সময় খালি নেই। আপনার তথ্য পাঠান, আমরা ফোন করে সময় ঠিক করব।",
    submit: "ফ্রি HR চেক বুক করুন",
    reassure: "ফ্রি, ৩০ মিনিট, কোনো বাধ্যবাধকতা নেই",
    done: "আপনার HR চেক বুক হয়েছে।",
    doneBody: "নির্ধারিত সময়ে আমরা ফোন করব। ইমেইল দিলে একটি নিশ্চিতকরণ পাঠানো হচ্ছে।",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await resolveLocale(params);
  return pageMeta({ locale, path: "/book", title: COPY[locale].title, description: COPY[locale].desc });
}

export default async function BookPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await resolveLocale(params);
  const c = COPY[locale];
  const dict = getDict(locale);
  const slots = await db.callSlot.findMany({
    where: { leadId: null, startsAt: { gt: new Date() } },
    orderBy: { startsAt: "asc" },
    take: 40,
  });
  const grouped = new Map<string, { id: string; label: string }[]>();
  for (const slot of slots) {
    const day = dhakaDay(slot.startsAt);
    const time = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true }).format(slot.startsAt);
    grouped.set(day, [...(grouped.get(day) ?? []), { id: slot.id, label: time }]);
  }
  const days = [...grouped.entries()].slice(0, 5).map(([day, times]) => ({ day: formatDate(locale, `${day}T12:00:00+06:00`), times }));

  return (
    <div className="wrap section grid gap-x-8 gap-y-10 lg:grid-cols-16">
      <div className="lg:col-span-7">
        <h1 className="display">{c.h1}</h1>
        <p className="lede mt-5">{c.sub}</p>
        <ul className="mt-8 border-b border-line">
          {c.points.map((point) => (
            <li key={point} className="flex gap-3 border-t border-line py-3">
              <CheckCircle size={20} className="mt-0.5 flex-none text-accent" aria-hidden />
              <span>{point}</span>
            </li>
          ))}
        </ul>
        <div className="relative mt-8 aspect-[16/9] max-lg:hidden">
          <PhotoFill photo={PHOTOS.teamDiscussion} sizes="40vw" />
        </div>
      </div>
      <div className="tile h-auto lg:col-span-9">
        <LeadForm
          locale={locale}
          dict={dict.form}
          kind="HR_CHECK"
          source="book_page"
          submit={c.submit}
          reassurance={c.reassure}
          successTitle={c.done}
          successBody={c.doneBody}
        >
          {days.length > 0 ? <BookingFields legend={c.slotTitle} days={days} /> : <p className="hint">{c.noSlots}</p>}
        </LeadForm>
      </div>
    </div>
  );
}
