import { CalendarBlank, MapPin, Monitor } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { startBookedExamAction } from "@/actions/learning";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate, formatNumber, resolveLocale, tr } from "@/lib/i18n";
import { requireUser } from "@/lib/session";

const COPY = {
  en: { title: "My exams", none: "You have no exam slots booked.", book: "Book my exam slot", start: "Start the exam", resume: "Resume", result: "See my result", opensAt: "Opens at the scheduled time", closed: "This exam window has closed. Please contact us to rebook.", pending: "Waiting for payment", online: "Online", centre: "At a centre", score: "Score", windowMsg: "The exam can only be started during its scheduled window.", centreNote: "Sit this exam at the centre. Sign in there and start it during your slot." },
  bn: { title: "আমার পরীক্ষা", none: "আপনার কোনো পরীক্ষার সময় বুক করা নেই।", book: "পরীক্ষার সময় বুক করুন", start: "পরীক্ষা শুরু করুন", resume: "চালিয়ে যান", result: "আমার ফল দেখুন", opensAt: "নির্ধারিত সময়ে খুলবে", closed: "এই পরীক্ষার সময় শেষ। নতুন সময়ের জন্য যোগাযোগ করুন।", pending: "পেমেন্টের অপেক্ষায়", online: "অনলাইন", centre: "কেন্দ্রে", score: "নম্বর", windowMsg: "নির্ধারিত সময়ের মধ্যেই শুধু পরীক্ষা শুরু করা যাবে।", centreNote: "এই পরীক্ষা কেন্দ্রে দিতে হবে। সেখানে সাইন ইন করে নির্ধারিত সময়ে শুরু করুন।" },
};

export default async function MyExamsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ window?: string }> }) {
  const locale = await resolveLocale(params);
  const user = await requireUser(locale, `/${locale}/dashboard/exams`);
  const c = COPY[locale];
  const { window: windowState } = await searchParams;
  const bookings = await db.examBooking.findMany({
    where: { userId: user.id, status: { not: "CANCELLED" } },
    orderBy: { createdAt: "desc" },
    include: { exam: true, session: true, attempt: true },
  });
  const now = new Date();
  return (
    <div className="max-w-3xl">
      <h1 className="section-title">{c.title}</h1>
      {windowState === "closed" && <p role="alert" className="mt-4 bg-warn-soft p-3">{c.windowMsg}</p>}
      {bookings.length === 0 ? (
        <div className="card mt-6 p-6">
          <p className="text-muted">{c.none}</p>
          <Link href={`/${locale}/certification-exam`} className="btn btn-primary mt-4">{c.book}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {bookings.map((booking) => {
            const online = booking.session.mode === "ONLINE";
            const Icon = online ? Monitor : MapPin;
            const inWindow = now >= booking.session.startsAt && now <= booking.session.endsAt;
            const canStart = booking.status === "CONFIRMED" && inWindow;
            const isOver = now > booking.session.endsAt;
            return (
              <li key={booking.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0 flex-1 basis-64">
                  <h2 className="font-semibold">{tr(locale, booking.exam.titleEn, booking.exam.titleBn)}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><CalendarBlank size={15} aria-hidden /> {formatDate(locale, booking.session.startsAt, true)}</span>
                    <span className="inline-flex items-center gap-1"><Icon size={15} aria-hidden /> {online ? c.online : booking.session.venue ?? c.centre}</span>
                  </p>
                  {!online && booking.status === "CONFIRMED" && <p className="mt-1 text-sm text-muted">{c.centreNote}</p>}
                </div>
                {booking.status === "PENDING" && <span className="tag tag-warn">{c.pending}</span>}
                {booking.attempt?.submittedAt ? (
                  <Link href={`/${locale}/exam/${booking.attempt.id}`} className="btn btn-secondary btn-sm">{c.result}: {formatNumber(locale, booking.attempt.percent ?? 0)}%</Link>
                ) : booking.attempt ? (
                  <Link href={`/${locale}/exam/${booking.attempt.id}`} className="btn btn-primary btn-sm">{c.resume}</Link>
                ) : canStart ? (
                  <form action={startBookedExamAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="bookingId" value={booking.id} />
                    <SubmitButton className="btn btn-primary btn-sm">{c.start}</SubmitButton>
                  </form>
                ) : booking.status === "CONFIRMED" ? (
                  <span className={`tag ${isOver ? "tag-warn" : ""}`}>{isOver ? c.closed : c.opensAt}</span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
