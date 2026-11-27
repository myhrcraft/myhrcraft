import Link from "next/link";
import { moveLeadAction } from "@/actions/admin";
import { LEAD_KIND_LABEL, LEAD_STAGES, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Lead pipeline" };

export default async function LeadsPage() {
  await requirePermission("leads.manage");
  const leads = await db.lead.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  const now = new Date();
  return (
    <div>
      <PageHeader title="Lead pipeline" />
      <div className="table-scroll flex gap-2 pb-4">
        {LEAD_STAGES.map((stage) => {
          const rows = leads.filter((lead) => lead.status === stage.value);
          return (
            <section key={stage.value} aria-label={stage.label} className="min-w-[11.75rem] flex-1 bg-sunken p-2.5">
              <h2 className="mb-2 flex justify-between px-1 font-semibold">{stage.label} <span className="text-muted tabular-nums">{rows.length}</span></h2>
              <ul className="space-y-2">
                {rows.map((lead) => {
                  const overdue = lead.followUpAt && lead.followUpAt < now && !["WON", "LOST"].includes(lead.status);
                  return (
                    <li key={lead.id} className="card p-3">
                      <Link href={`/admin/leads/${lead.id}`} className="font-semibold hover:text-accent">{lead.name}</Link>
                      <p className="text-sm text-muted">{lead.company ?? lead.phone ?? lead.email}</p>
                      <p className="mt-1 flex flex-wrap gap-1"><span className="tag">{LEAD_KIND_LABEL[lead.kind]}</span></p>
                      <p className={`mt-1 text-xs ${overdue ? "font-semibold text-warn" : "text-muted"}`}>
                        {lead.followUpAt ? `Follow up ${formatDate("en", lead.followUpAt)}` : formatDate("en", lead.createdAt)}
                      </p>
                      <form action={moveLeadAction} className="mt-2 flex flex-wrap gap-2">
                        <input type="hidden" name="id" value={lead.id} />
                        <label className="sr-only" htmlFor={`stage-${lead.id}`}>Stage</label>
                        <select id={`stage-${lead.id}`} name="status" defaultValue={lead.status} className="input min-h-9 basis-full ps-2 py-1 text-sm">
                          {LEAD_STAGES.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                        <button type="submit" className="btn btn-secondary btn-sm min-h-9 flex-1 justify-center">Move</button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
