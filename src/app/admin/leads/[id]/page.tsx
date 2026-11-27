import { notFound } from "next/navigation";
import { addLeadNoteAction, convertLeadAction, updateLeadAction } from "@/actions/admin";
import { dhakaInput, LEAD_KIND_LABEL, LEAD_STAGES, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("leads.manage");
  const { id } = await params;
  const [lead, staff] = await Promise.all([
    db.lead.findUnique({ where: { id }, include: { notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } }, slot: true, client: true } }),
    db.user.findMany({ where: { role: { in: ["ADMIN", "MANAGER"] } }, select: { id: true, name: true } }),
  ]);
  if (!lead) notFound();
  const facts = [
    ["Type", LEAD_KIND_LABEL[lead.kind]],
    ["Phone", lead.phone],
    ["Email", lead.email],
    ["Company", lead.company],
    ["Size", lead.companySize],
    ["Source", lead.source],
    ["Language", lead.locale === "bn" ? "Bangla" : "English"],
    ["Received", formatDate("en", lead.createdAt, true)],
    ["HR check call", lead.slot ? formatDate("en", lead.slot.startsAt, true) : null],
  ].filter(([, value]) => value);
  const meta = lead.meta as Record<string, unknown> | null;
  return (
    <div className="max-w-5xl">
      <PageHeader title={lead.name} back={{ href: "/admin/leads", label: "Lead pipeline" }} />
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <Panel title="Details">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-medium break-words">{value}</dd></div>
              ))}
            </dl>
            {lead.message && <p className="mt-3 border-t border-line pt-3 whitespace-pre-wrap">{lead.message}</p>}
            {meta && Object.keys(meta).length > 0 && (
              <pre className="mt-3 overflow-x-auto bg-sunken p-3 text-xs">{JSON.stringify(meta, null, 2)}</pre>
            )}
          </Panel>
          <Panel title="Notes">
            <form action={addLeadNoteAction} className="grid gap-2">
              <input type="hidden" name="leadId" value={lead.id} />
              <label htmlFor="note" className="sr-only">Add a note</label>
              <textarea id="note" name="body" className="input" rows={3} placeholder="What happened on this call?" required />
              <SubmitButton className="btn btn-secondary btn-sm justify-self-start">Add note</SubmitButton>
            </form>
            <ul className="mt-4 divide-y divide-line">
              {lead.notes.map((note) => (
                <li key={note.id} className="py-2.5">
                  <p className="whitespace-pre-wrap">{note.body}</p>
                  <p className="mt-0.5 text-xs text-muted">{note.author?.name}, {formatDate("en", note.createdAt, true)}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <div className="space-y-5">
          <Panel title="Pipeline">
            <form action={updateLeadAction} className="grid gap-3">
              <input type="hidden" name="id" value={lead.id} />
              <SelectField name="status" label="Stage" defaultValue={lead.status} options={LEAD_STAGES.map((stage) => ({ value: stage.value, label: stage.label }))} />
              <TextField name="followUpAt" type="datetime-local" label="Follow up on" defaultValue={dhakaInput(lead.followUpAt)} />
              <SelectField name="assignedToId" label="Owner" placeholder="Unassigned" defaultValue={lead.assignedToId ?? ""} options={staff.map((person) => ({ value: person.id, label: person.name }))} />
              <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save</SubmitButton>
            </form>
          </Panel>
          <Panel title="Client record">
            <form action={convertLeadAction}>
              <input type="hidden" name="id" value={lead.id} />
              <SubmitButton className="btn btn-secondary btn-sm">{lead.client ? "Open client record" : "Mark won and create client"}</SubmitButton>
            </form>
          </Panel>
        </div>
      </div>
    </div>
  );
}
