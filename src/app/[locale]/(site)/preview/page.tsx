import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PreviewLink } from "@/components/preview-link";
import { CURRICULUM } from "@/content/curriculum";
import { SERVICES } from "@/content/services";
import { db } from "@/lib/db";
import { resolveLocale } from "@/lib/i18n";
import { PREVIEW, previewAccounts } from "@/lib/preview";
import { signValue } from "@/lib/signed";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "All pages", robots: { index: false, follow: false } };

type Item = { label: string; href: string };

function Group({ id, title, note, items, as }: { id?: string; title: string; note?: string; items: Item[]; as?: { email: string; password: string } }) {
  return (
    <section id={id} className="scroll-mt-16 border-t border-line py-8 lg:grid lg:grid-cols-16 lg:gap-x-8">
      <div className="lg:col-span-5">
        <h2 className="text-2xl">{title}</h2>
        {note && <p className="mt-2 max-w-[38ch] text-sm text-muted">{note}</p>}
      </div>
      <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:col-span-11 lg:mt-0">
        {items.map((item) => (
          <li key={item.href} className="text-[0.9375rem]">
            {as ? <PreviewLink href={item.href} {...as}>{item.label}</PreviewLink> : <Link href={item.href} className="link">{item.label}</Link>}
            <span className="meta block truncate">{item.href}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Every page of the site, including signed-in ones, one click each. Exists only in UI preview mode. */
export default async function PreviewIndex({ params }: { params: Promise<{ locale: string }> }) {
  if (!PREVIEW) notFound();
  const locale = await resolveLocale(params);
  const l = (path: string) => `/${locale}${path}`;

  const [lead, client, batch, post, question, adminCourse, project, trainerUser] = await Promise.all([
    db.lead.findFirst({ where: { status: "CALL_BOOKED" } }),
    db.client.findFirst(),
    db.batch.findFirst({ where: { slug: "hr-essentials-dhaka" } }),
    db.post.findFirst({ where: { slug: "sample-draft-article" } }),
    db.question.findFirst(),
    db.course.findFirst({ where: { slug: "hr-generalist" }, include: { modules: { orderBy: { sort: "asc" }, include: { lessons: { orderBy: { sort: "asc" } } } } } }),
    db.project.findFirst({ where: { status: "ACTIVE" }, orderBy: { createdAt: "asc" } }),
    db.user.findUnique({ where: { email: "trainer@hrcraft.test" } }),
  ]);
  const lessons = adminCourse?.modules.flatMap((module) => module.lessons) ?? [];
  // The sample exam stays open however long ago the preview data was made.
  await db.examAttempt.updateMany({ where: { id: "preview-exam-open", submittedAt: null }, data: { deadlineAt: new Date(Date.now() + 40 * 60_000) } });

  const accounts = previewAccounts();
  const learner = accounts.learner;
  const staff = accounts.admin;

  const marketing: Item[] = [
    { label: "Home", href: l("") },
    { label: "Consultancy", href: l("/consultancy") },
    ...SERVICES.map((service) => ({ label: `Service: ${service.title.en}`, href: l(`/consultancy/${service.slug}`) })),
    { label: "SME plans", href: l("/sme-plans") },
    { label: "Book a free HR check", href: l("/book") },
    { label: "HR health check", href: l("/health-check") },
    { label: "About", href: l("/about") },
    { label: "Contact", href: l("/contact") },
    { label: "Search", href: l("/search?q=payroll") },
    { label: "Trainer profile", href: l("/authors/demo-trainer") },
    { label: "Learner public profile", href: l("/u/demo-learner") },
    { label: "Page not found", href: l("/this-page-does-not-exist") },
  ];
  const learning: Item[] = [
    { label: "Online courses", href: l("/courses") },
    { label: "Course page", href: l("/courses/hr-generalist") },
    { label: "Free lesson preview", href: l("/courses/hr-generalist/preview") },
    { label: "Classroom batches", href: l("/offline-courses") },
    { label: "Batch page", href: l("/offline-courses/hr-essentials-dhaka") },
    { label: "30-Day Certification", href: l("/30-day-certification") },
    { label: "30-Day: free Day 1", href: l("/30-day-certification/day-1") },
    { label: "Practice Arena", href: l("/practice") },
    { label: "Practice question", href: l(`/practice/${question?.slug ?? ""}`) },
    { label: "Leaderboard", href: l("/leaderboard") },
    { label: "Certification exam", href: l("/certification-exam") },
    { label: "Blog", href: l("/blog") },
    { label: "Blog article", href: l("/blog/final-settlement-checklist") },
    { label: "Templates", href: l("/templates") },
    { label: "Template download form", href: l("/templates/labour-act-checklist") },
    { label: "Template after download", href: l(`/templates/labour-act-checklist/view?sig=${signValue("template:labour-act-checklist")}`) },
  ];
  const payments: Item[] = [
    { label: "Checkout", href: l(`/checkout?type=BATCH&id=${batch?.id ?? ""}`) },
    { label: "Payment successful", href: l("/checkout/result?tran=PREVIEW0001") },
    { label: "Payment failed", href: l("/checkout/result?tran=PREVIEW0006") },
    { label: "Payment pending", href: l("/checkout/result?tran=PREVIEW0007") },
    { label: "Payment under review", href: l("/checkout/result?tran=PREVIEW0008") },
    { label: "Classroom ticket with QR", href: l("/ticket/preview-ticket") },
    { label: "Ticket waiting for payment", href: l("/ticket/preview-ticket-pending") },
    { label: "Verify a certificate", href: l("/verify") },
    { label: "Valid certificate", href: l("/verify/HC-2026-PREVIEW") },
    { label: "Cancelled certificate", href: l("/verify/HC-2026-REVOKED") },
    { label: "Unknown certificate", href: l("/verify/HC-2026-UNKNOWN") },
  ];
  const account: Item[] = [
    { label: "Sign in", href: l("/sign-in") },
    { label: "Sign up", href: l("/sign-up") },
    { label: "Forgot password", href: l("/forgot-password") },
    { label: "Reset password", href: l("/reset-password?token=preview") },
    { label: "Privacy policy", href: l("/privacy") },
    { label: "Terms of service", href: l("/terms") },
    { label: "Refund policy", href: l("/refund") },
    { label: "Quality policy", href: l("/quality-policy") },
  ];
  const signedIn: Item[] = [
    { label: "Dashboard", href: l("/dashboard") },
    { label: "My courses", href: l("/dashboard/courses") },
    { label: "Inside a course", href: l("/learn/hr-generalist") },
    ...lessons.map((lesson) => ({ label: `Lesson (${lesson.kind.toLowerCase()}): ${lesson.titleEn}`, href: l(`/learn/hr-generalist/${lesson.id}`) })),
    { label: "30-day board, on day 12", href: l("/dashboard/challenge") },
    { label: "30-day chip: finished", href: l("/dashboard/challenge/1") },
    { label: "30-day chip: changes requested", href: l("/dashboard/challenge/10") },
    { label: "30-day chip: open today", href: l("/dashboard/challenge/12") },
    { label: "30-day chip: quiz", href: l(`/dashboard/challenge/${CURRICULUM.find((item) => item.kind === "QUIZ")?.day ?? 7}`) },
    { label: "My exams", href: l("/dashboard/exams") },
    { label: "Exam room, in progress", href: l("/exam/preview-exam-open") },
    { label: "Exam result, passed", href: l("/exam/preview-exam-passed") },
    { label: "My certificates", href: l("/dashboard/certificates") },
    { label: "Orders and refunds", href: l("/dashboard/orders") },
    { label: "Profile", href: l("/dashboard/profile") },
  ];
  const admin: Item[] = [
    { label: "Overview", href: "/admin" },
    { label: "Lead pipeline", href: "/admin/leads" },
    { label: "One lead", href: `/admin/leads/${lead?.id ?? ""}` },
    { label: "Call slots", href: "/admin/slots" },
    { label: "Clients", href: "/admin/clients" },
    { label: "One client", href: `/admin/clients/${client?.id ?? ""}` },
    { label: "New client form", href: "/admin/clients/new" },
    { label: "Projects and audits", href: "/admin/projects" },
    { label: "One project with tasks", href: `/admin/projects/${project?.id ?? ""}` },
    { label: "New project form", href: "/admin/projects/new" },
    { label: "Batches", href: "/admin/batches" },
    { label: "One batch", href: `/admin/batches/${batch?.id ?? ""}` },
    { label: "New batch form", href: "/admin/batches/new" },
    { label: "Trainer pool", href: "/admin/trainers" },
    { label: "One trainer, sessions and fees", href: `/admin/trainers/${trainerUser?.id ?? ""}` },
    { label: "Check-in a ticket", href: "/admin/check-in/preview-ticket" },
    { label: "Courses", href: "/admin/courses" },
    { label: "One course", href: `/admin/courses/${adminCourse?.id ?? ""}` },
    { label: "New course form", href: "/admin/courses/new" },
    { label: "One lesson", href: `/admin/courses/${adminCourse?.id ?? ""}/lessons/${lessons[0]?.id ?? ""}` },
    { label: "30-day content", href: "/admin/challenge" },
    { label: "Review work", href: "/admin/work" },
    { label: "Question bank", href: "/admin/questions" },
    { label: "One question", href: `/admin/questions/${question?.id ?? ""}` },
    { label: "New question form", href: "/admin/questions/new" },
    { label: "Exams", href: "/admin/exams" },
    { label: "Certificates", href: "/admin/certificates" },
    { label: "Blog", href: "/admin/blog" },
    { label: "One draft post", href: `/admin/blog/${post?.id ?? ""}` },
    { label: "New post form", href: "/admin/blog/new" },
    { label: "Site content", href: "/admin/content" },
    { label: "Orders and refunds", href: "/admin/orders" },
    { label: "Finance", href: "/admin/finance" },
    { label: "People", href: "/admin/users" },
    { label: "Audit log", href: "/admin/audit" },
  ];

  return (
    <div className="wrap section">
      <h1 className="display">All pages</h1>
      <p className="lede mt-5">Every page of the site with sample data. Nothing here is online, and nothing else needs to be running. Signed-in links sign you in with a demo account first.</p>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.values(accounts).map((account) => (
          <li key={account.label} className="bg-sunken p-4">
            <PreviewLink href={account.home} email={account.email} password={account.password}>Open as {account.label}</PreviewLink>
            <span className="meta block">{account.note}</span>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <Group id="admin" title="Admin portal" note="Opens as the admin. The manager and the trainer see fewer pages." items={admin} as={staff} />
        <Group title="Website" items={marketing} />
        <Group title="Learning" items={learning} />
        <Group title="Payments, tickets and certificates" note="Payment uses a test page. No money moves." items={payments} />
        <Group title="Account and legal" items={account} />
        <Group title="Learner dashboard" note="Opens as Demo Learner, who is on day 12 of the 30 days and part-way through a course." items={signedIn} as={learner} />
      </div>
    </div>
  );
}
