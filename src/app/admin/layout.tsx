import { Article, Buildings, CalendarBlank, Certificate, ChartLine, ChalkboardTeacher, ClipboardText, Funnel, GraduationCap, House, IdentificationBadge, Kanban, ListChecks, Notebook, Exam, PencilSimpleLine, Receipt, ShieldCheck, Target, UsersFour } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "../globals.css";
import { Logo } from "@/components/logo";
import { NavLink } from "@/components/nav-link";
import { PreviewBar } from "@/components/preview-bar";
import { SignOutButton } from "@/components/sign-out-button";
import { fontClasses } from "@/lib/fonts";
import { canAny, ROLE_LABELS, type Permission } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "MYHRCRAFT Admin", template: "%s | MYHRCRAFT Admin" },
  robots: { index: false, follow: false },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { colorScheme: "light dark" };

const LINKS: { href: string; label: string; icon: Icon; permission: Permission | readonly Permission[] }[] = [
  { href: "/admin", label: "Overview", icon: House, permission: "portal.access" },
  { href: "/admin/leads", label: "Lead pipeline", icon: Funnel, permission: "leads.manage" },
  { href: "/admin/slots", label: "Call slots", icon: CalendarBlank, permission: "slots.manage" },
  { href: "/admin/clients", label: "Clients", icon: Buildings, permission: "clients.manage" },
  { href: "/admin/projects", label: "Projects and audits", icon: Kanban, permission: "projects.view" },
  { href: "/admin/batches", label: "Batches", icon: ChalkboardTeacher, permission: "batches.view" },
  { href: "/admin/trainers", label: "Trainer pool", icon: IdentificationBadge, permission: "trainers.manage" },
  { href: "/admin/courses", label: "Courses", icon: GraduationCap, permission: "courses.view" },
  { href: "/admin/challenge", label: "30-day content", icon: Target, permission: "challenge.content" },
  { href: "/admin/work", label: "Review work", icon: ClipboardText, permission: ["work.grade", "challenge.assess", "reviews.moderate"] },
  { href: "/admin/questions", label: "Question bank", icon: ListChecks, permission: "questions.manage" },
  { href: "/admin/exams", label: "Exams", icon: Exam, permission: "exams.view" },
  { href: "/admin/certificates", label: "Certificates", icon: Certificate, permission: "certificates.view" },
  { href: "/admin/blog", label: "Blog", icon: Article, permission: "blog.manage" },
  { href: "/admin/content", label: "Site content", icon: PencilSimpleLine, permission: "content.manage" },
  { href: "/admin/orders", label: "Orders and refunds", icon: Receipt, permission: "orders.view" },
  { href: "/admin/finance", label: "Finance", icon: ChartLine, permission: "finance.view" },
  { href: "/admin/users", label: "People", icon: UsersFour, permission: "users.view" },
  { href: "/admin/audit", label: "Audit log", icon: ShieldCheck, permission: "audit.view" },
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const me = await requirePermission("portal.access");
  return (
    <html lang="en" className={fontClasses}>
      <body className="flex min-h-dvh flex-col">
        <PreviewBar />
        <header className="sticky top-0 z-20 border-b border-line bg-surface">
          <div className="flex h-12 items-stretch justify-between gap-3 ps-4">
            <Link href="/admin" className="flex items-center gap-2"><Logo /><span className="tag">{ROLE_LABELS[me.role]}</span></Link>
            <div className="flex items-stretch">
              <Link href="/en/dashboard" className="shell-link gap-2"><Notebook size={16} aria-hidden /> <span className="hidden sm:inline">My dashboard</span></Link>
              <SignOutButton locale="en" label="Sign out" />
            </div>
          </div>
        </header>
        <div className="flex flex-1 flex-col lg:flex-row">
          <nav aria-label="Admin" className="border-b border-line lg:w-56 lg:flex-none lg:border-b-0 lg:border-e">
            <ul className="flex overflow-x-auto lg:sticky lg:top-12 lg:max-h-[calc(100dvh-3rem)] lg:flex-col lg:overflow-y-auto lg:py-2">
              {LINKS.filter((link) => canAny(me.role, typeof link.permission === "string" ? [link.permission] : link.permission)).map(({ href, label, icon: Icon }) => (
                <li key={href} className="flex-none">
                  <NavLink href={href} exact={href === "/admin"} className="side-link">
                    <Icon size={18} aria-hidden className="text-muted" /> {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
