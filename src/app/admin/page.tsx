import Link from "next/link";
import { LEAD_KIND_LABEL, PageHeader, Panel, ProjectStatusTag, StatTile } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatBdt, formatDate, formatNumber } from "@/lib/i18n";
import { isLate, sortProjects, trainerFees } from "@/lib/project-logic";
import { can, canAny, type Permission } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Overview" };

export default async function AdminHome() {
  const me = await requirePermission("portal.access");
  const allowed = (permission: Permission | readonly Permission[]) =>
    typeof permission === "string" ? can(me.role, permission) : canAny(me.role, permission);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [newLeads, followUps, monthLeads, monthRevenue, learners, activeChallenge, pendingWork, solved, ctas, nextCalls, subscribers, certificates, openProjects, lateTasks, unpaidFees] = await Promise.all([
    db.lead.count({ where: { status: "NEW" } }),
    db.lead.findMany({ where: { followUpAt: { lte: new Date(now.getTime() + 86_400_000) }, status: { notIn: ["WON", "LOST"] } }, orderBy: { followUpAt: "asc" }, take: 6 }),
    db.lead.count({ where: { createdAt: { gte: monthStart } } }),
    db.order.aggregate({ where: { status: "PAID", paidAt: { gte: monthStart } }, _sum: { amount: true } }),
    db.user.count({ where: { role: "LEARNER" } }),
    db.challengeEnrollment.count({ where: { finishedAt: null } }),
    db.assignmentSubmission.count({ where: { status: "SUBMITTED" } }).then(async (n) => n + (await db.chipProgress.count({ where: { status: "SUBMITTED" } }))),
    db.pointEvent.count({ where: { source: "PRACTICE", createdAt: { gte: monthStart } } }),
    db.ctaEvent.groupBy({ by: ["cta"], where: { createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } }, _count: { cta: true }, orderBy: { _count: { cta: "desc" } }, take: 12 }),
    db.callSlot.findMany({ where: { leadId: { not: null }, startsAt: { gte: now } }, orderBy: { startsAt: "asc" }, take: 6, include: { lead: true } }),
    db.subscriber.count({ where: { unsubscribedAt: null } }),
    db.certificate.count({ where: { revokedAt: null } }),
    db.project.findMany({ where: { status: { not: "DONE" } }, include: { client: { select: { name: true } } } }),
    db.projectTask.count({ where: { status: { not: "DONE" }, dueOn: { lt: now }, project: { status: { not: "DONE" } } } }),
    db.trainerAssignment.findMany({ where: { paidAt: null }, select: { feeBdt: true, paidAt: true } }),
  ]);

  const deadlines = sortProjects(openProjects).filter((project) => project.status === "ACTIVE").slice(0, 6);
  // Each tile shows only to roles that can open the page it leads to.
  const stats: { label: string; value: string; href: string; alert?: boolean; permission: Permission | readonly Permission[] }[] = [
    { label: "New leads", value: formatNumber("en", newLeads), href: "/admin/leads", permission: "leads.manage" },
    { label: "Leads this month", value: formatNumber("en", monthLeads), href: "/admin/leads", permission: "leads.manage" },
    { label: "Revenue this month", value: formatBdt("en", monthRevenue._sum.amount ?? 0), href: "/admin/finance", permission: "dashboard.money" },
    { label: "Work to review", value: formatNumber("en", pendingWork), href: "/admin/work", permission: ["work.grade", "challenge.assess"] },
    { label: "Learners", value: formatNumber("en", learners), href: "/admin/users?role=LEARNER", permission: "users.view" },
    { label: "Active 30-day learners", value: formatNumber("en", activeChallenge), href: "/admin/work", permission: "challenge.assess" },
    { label: "Questions solved this month", value: formatNumber("en", solved), href: "/admin/questions", permission: "questions.manage" },
    { label: "Certificates issued", value: formatNumber("en", certificates), href: "/admin/certificates", permission: "certificates.view" },
    { label: "Newsletter subscribers", value: formatNumber("en", subscribers), href: "/admin/content", permission: "content.manage" },
    { label: "Open projects", value: formatNumber("en", openProjects.length), href: "/admin/projects", permission: "projects.manage" },
    { label: "Project tasks past deadline", value: formatNumber("en", lateTasks), href: "/admin/projects", alert: lateTasks > 0, permission: "projects.manage" },
    { label: "Trainer fees owed", value: formatBdt("en", trainerFees(unpaidFees).owed), href: "/admin/trainers", permission: "trainers.manage" },
  ];

  return (
    <div className="max-w-6xl">
      <PageHeader title="Overview" />
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.filter((stat) => allowed(stat.permission)).map((stat) => (
          <StatTile key={stat.label} label={stat.label} value={stat.value} href={stat.href} alert={stat.alert} />
        ))}
      </dl>
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {allowed("leads.manage") && <Panel title="Upcoming HR check calls">
          {nextCalls.length === 0 ? <p className="text-muted">None booked.</p> : (
            <ul className="divide-y divide-line">
              {nextCalls.map((slot) => (
                <li key={slot.id} className="py-2">
                  <Link href={`/admin/leads/${slot.leadId}`} className="font-medium hover:text-accent">{slot.lead?.name}</Link>
                  <p className="text-sm text-muted">{formatDate("en", slot.startsAt, true)}, {slot.lead?.phone}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>}
        {allowed("leads.manage") && <Panel title="Follow-ups due">
          {followUps.length === 0 ? <p className="text-muted">Nothing due.</p> : (
            <ul className="divide-y divide-line">
              {followUps.map((lead) => (
                <li key={lead.id} className="py-2">
                  <Link href={`/admin/leads/${lead.id}`} className="font-medium hover:text-accent">{lead.name}</Link>
                  <p className="text-sm text-muted">{LEAD_KIND_LABEL[lead.kind]}, due {lead.followUpAt && formatDate("en", lead.followUpAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>}
        {allowed("projects.manage") && <Panel title="Project deadlines" className="lg:col-span-2">
          {deadlines.length === 0 ? <p className="text-muted">No active projects.</p> : (
            <ul className="divide-y divide-line">
              {deadlines.map((project) => (
                <li key={project.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                  <span>
                    <Link href={`/admin/projects/${project.id}`} className="font-medium hover:text-accent">{project.title}</Link>
                    <span className="block text-sm text-muted">{project.client.name}</span>
                  </span>
                  <span className="flex items-center gap-3 text-sm">
                    <ProjectStatusTag status={project.status} />
                    <span className={isLate({ status: project.status, dueOn: project.dueOn }, now) ? "font-semibold text-warn" : "text-muted"}>{project.dueOn ? formatDate("en", project.dueOn) : "No deadline"}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>}
        {allowed("leads.manage") && <Panel title="CTA clicks, last 30 days" className="lg:col-span-2">
          {ctas.length === 0 ? <p className="text-muted">No clicks recorded yet.</p> : (
            <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {ctas.map((row) => (
                <li key={row.cta} className="flex justify-between gap-3 py-1 text-[0.9375rem]">
                  <code className="truncate">{row.cta}</code>
                  <span className="font-semibold tabular-nums">{formatNumber("en", row._count.cta)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>}
      </div>
    </div>
  );
}
