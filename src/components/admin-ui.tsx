import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, action, back }: { title: string; action?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && <Link href={back.href} className="text-sm text-muted hover:text-accent">{back.label}</Link>}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl">{title}</h1>
        {action}
      </div>
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function StatTile({ label, value, href, alert }: { label: string; value: ReactNode; href?: string; alert?: boolean }) {
  const body = (
    <>
      <dd className={`text-2xl tabular-nums ${alert ? "text-warn" : ""}`}>{value}</dd>
      <dt className="text-sm text-muted">{label}</dt>
    </>
  );
  return href ? <Link href={href} className="card p-4 hover:border-ink">{body}</Link> : <div className="card p-4">{body}</div>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="bg-sunken p-6 text-muted">{children}</p>;
}

/** datetime-local value in Bangladesh time, for prefilling forms. */
export function dhakaInput(value: Date | null | undefined): string {
  if (!value) return "";
  return new Date(value.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export function CheckboxField({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} /> {label}
    </label>
  );
}

export const LEAD_STAGES = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "CALL_BOOKED", label: "Call booked" },
  { value: "PROPOSAL", label: "Proposal" },
  { value: "WON", label: "Won" },
  { value: "LOST", label: "Lost" },
] as const;

export const PROJECT_STATUSES = [
  { value: "PLANNED", label: "Planned" },
  { value: "ACTIVE", label: "Active" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "DONE", label: "Done" },
];

export const TASK_STATUSES = [
  { value: "TODO", label: "To do" },
  { value: "DOING", label: "In progress" },
  { value: "DONE", label: "Done" },
];

export function ProjectStatusTag({ status }: { status: string }) {
  const tone = status === "ACTIVE" ? "tag-accent" : status === "ON_HOLD" ? "tag-warn" : "";
  return <span className={`tag ${tone}`}>{PROJECT_STATUSES.find((row) => row.value === status)?.label ?? status}</span>;
}

export const LEAD_KIND_LABEL: Record<string, string> = {
  HR_CHECK: "Free HR check",
  PROPOSAL: "Proposal request",
  CONTACT: "Contact form",
  SME_PLAN: "SME plan",
  IN_HOUSE: "In-house training",
  TEMPLATE: "Template download",
  HEALTH_CHECK: "Health check",
};
