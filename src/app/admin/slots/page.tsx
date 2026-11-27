import Link from "next/link";
import { createSlotsAction, deleteSlotAction } from "@/actions/admin";
import { Empty, PageHeader, Panel } from "@/components/admin-ui";
import { TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Call slots" };

export default async function SlotsPage() {
  await requirePermission("slots.manage");
  const slots = await db.callSlot.findMany({ where: { startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, include: { lead: { select: { id: true, name: true } } } });
  return (
    <div className="max-w-4xl">
      <PageHeader title="Free HR check slots" />
      <Panel title="Open new times">
        <form action={createSlotsAction} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
          <TextField name="day" type="date" label="Day" required />
          <TextField name="times" label="Times (Bangladesh time, 24-hour)" defaultValue="10:00, 11:00, 15:00, 16:00" required />
          <SubmitButton>Open slots</SubmitButton>
        </form>
      </Panel>
      <div className="mt-5">
        {slots.length === 0 ? <Empty>No upcoming slots. Visitors can still leave their details, and you can call them back.</Empty> : (
          <div className="card table-scroll">
            <table className="data-table">
              <thead><tr><th>Time</th><th>Booked by</th><th /></tr></thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.id}>
                    <td>{formatDate("en", slot.startsAt, true)}</td>
                    <td>{slot.lead ? <Link href={`/admin/leads/${slot.lead.id}`} className="link">{slot.lead.name}</Link> : <span className="text-muted">Open</span>}</td>
                    <td className="text-end">
                      {!slot.lead && (
                        <form action={deleteSlotAction}>
                          <input type="hidden" name="id" value={slot.id} />
                          <button type="submit" className="link text-sm">Remove</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
