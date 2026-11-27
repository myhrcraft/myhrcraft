import Link from "next/link";
import { Empty, PageHeader } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "Clients" };

export default async function ClientsPage() {
  await requirePermission("clients.manage");
  const clients = await db.client.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <div className="max-w-5xl">
      <PageHeader title="Clients" action={<Link href="/admin/clients/new" className="btn btn-primary btn-sm">New client</Link>} />
      {clients.length === 0 ? <Empty>No clients yet. Marking a lead as won creates a record here.</Empty> : (
        <div className="card table-scroll">
          <table className="data-table">
            <thead><tr><th>Company</th><th>Contact</th><th>Services bought</th></tr></thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id}>
                  <td><Link href={`/admin/clients/${client.id}`} className="link">{client.name}</Link></td>
                  <td>{client.contactName}<span className="block text-muted">{client.contactPhone}</span></td>
                  <td>{client.services.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
