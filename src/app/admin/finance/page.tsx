import Link from "next/link";
import { Empty, PageHeader, Panel, StatTile } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatBdt, formatDate } from "@/lib/i18n";
import { projectBalance, trainerFees } from "@/lib/project-logic";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Finance" };

const ITEM_LABEL: Record<string, string> = { COURSE: "Online courses", BATCH: "Offline batches", EXAM: "Certification exams", CHALLENGE: "30-Day program" };

function monthKey(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit" }).format(date).slice(0, 7);
}

export default async function FinancePage() {
  await requirePermission("finance.view");
  const since = new Date(Date.now() - 365 * 86_400_000);
  const [paid, byItem, refunded, leads, won, projects, unpaidFees, held] = await Promise.all([
    db.order.findMany({ where: { status: "PAID", paidAt: { gte: since } }, select: { amount: true, paidAt: true } }),
    db.order.groupBy({ by: ["itemType"], where: { status: "PAID" }, _sum: { amount: true }, _count: { itemType: true } }),
    db.order.aggregate({ where: { status: "REFUNDED" }, _sum: { amount: true }, _count: { id: true } }),
    db.lead.count(),
    db.lead.count({ where: { status: "WON" } }),
    db.project.findMany({ orderBy: { dueOn: { sort: "asc", nulls: "last" } }, include: { client: { select: { name: true } } } }),
    db.trainerAssignment.findMany({ where: { paidAt: null }, select: { feeBdt: true, paidAt: true } }),
    db.order.aggregate({ where: { status: "REVIEW" }, _sum: { amount: true }, _count: { id: true } }),
  ]);
  const months = new Map<string, number>();
  for (const order of paid) {
    if (!order.paidAt) continue;
    const key = monthKey(order.paidAt);
    months.set(key, (months.get(key) ?? 0) + order.amount);
  }
  const rows = [...months.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  const total = byItem.reduce((sum, row) => sum + (row._sum.amount ?? 0), 0);
  const dues = projects.filter((project) => projectBalance(project) > 0);
  const duesTotal = dues.reduce((sum, project) => sum + projectBalance(project), 0);
  const consultancyReceived = projects.reduce((sum, project) => sum + project.paidBdt, 0);

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Finance" />
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="card p-4"><dd className="text-2xl tabular-nums">{formatBdt("en", total)}</dd><dt className="text-sm text-muted">Total collected online</dt></div>
        <div className="card p-4"><dd className="text-2xl tabular-nums">{formatBdt("en", refunded._sum.amount ?? 0)}</dd><dt className="text-sm text-muted">Refunded ({refunded._count.id})</dt></div>
        <div className="card p-4"><dd className="text-2xl tabular-nums">{leads}</dd><dt className="text-sm text-muted">All leads</dt></div>
        <div className="card p-4"><dd className="text-2xl tabular-nums">{leads ? Math.round((won / leads) * 100) : 0}%</dd><dt className="text-sm text-muted">Lead win rate</dt></div>
        <StatTile label="Consultancy dues" value={formatBdt("en", duesTotal)} href="/admin/projects" />
        <StatTile label="Consultancy received" value={formatBdt("en", consultancyReceived)} href="/admin/projects" />
        <StatTile label="Trainer fees owed" value={formatBdt("en", trainerFees(unpaidFees).owed)} href="/admin/trainers" />
        <StatTile label={`Payments held for review (${held._count.id})`} value={formatBdt("en", held._sum.amount ?? 0)} href="/admin/orders" />
      </dl>
      <p className="text-sm text-muted">Online totals and monthly totals cover payments taken through the website. Consultancy amounts are typed in by staff on each project. Monthly SME plans billed outside the site are not included yet.</p>
      <Panel title="Dues by client">
        {dues.length === 0 ? <Empty>Nothing outstanding.</Empty> : (
          <div className="table-scroll">
            <table className="data-table">
              <thead><tr><th>Client and project</th><th>Deadline</th><th className="text-end">Agreed</th><th className="text-end">Received</th><th className="text-end">Due</th></tr></thead>
              <tbody>
                {dues.map((project) => (
                  <tr key={project.id}>
                    <td>{project.client.name}<Link href={`/admin/projects/${project.id}`} className="link block text-sm">{project.title}</Link></td>
                    <td>{project.dueOn ? formatDate("en", project.dueOn) : <span className="text-muted">Not set</span>}</td>
                    <td className="text-end tabular-nums">{formatBdt("en", project.feeBdt)}</td>
                    <td className="text-end tabular-nums">{formatBdt("en", project.paidBdt)}</td>
                    <td className="text-end font-semibold tabular-nums">{formatBdt("en", projectBalance(project))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Revenue by service">
          {byItem.length === 0 ? <Empty>No payments yet.</Empty> : (
            <table className="data-table">
              <thead><tr><th>Service</th><th className="text-end">Orders</th><th className="text-end">Revenue</th></tr></thead>
              <tbody>
                {byItem.map((row) => (
                  <tr key={row.itemType}>
                    <td>{ITEM_LABEL[row.itemType]}</td>
                    <td className="text-end tabular-nums">{row._count.itemType}</td>
                    <td className="text-end tabular-nums">{formatBdt("en", row._sum.amount ?? 0)}</td>
                  </tr>
                ))}
                {consultancyReceived > 0 && (
                  <tr>
                    <td>Consultancy projects</td>
                    <td className="text-end tabular-nums">{projects.filter((project) => project.paidBdt > 0).length}</td>
                    <td className="text-end tabular-nums">{formatBdt("en", consultancyReceived)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </Panel>
        <Panel title="Monthly totals">
          {rows.length === 0 ? <Empty>No payments yet.</Empty> : (
            <table className="data-table">
              <thead><tr><th>Month</th><th className="text-end">Online revenue</th></tr></thead>
              <tbody>
                {rows.map(([month, amount]) => (
                  <tr key={month}><td>{month}</td><td className="text-end tabular-nums">{formatBdt("en", amount)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </div>
    </div>
  );
}
