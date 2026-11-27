import Link from "next/link";
import { notFound } from "next/navigation";
import { saveClientAction, uploadClientDocumentAction } from "@/actions/admin";
import { PageHeader, Panel, ProjectStatusTag } from "@/components/admin-ui";
import { TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { requirePermission } from "@/lib/session";

export default async function ClientDetail({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("clients.manage");
  const { id } = await params;
  const isNew = id === "new";
  const client = isNew ? null : await db.client.findUnique({ where: { id }, include: { documents: { orderBy: { createdAt: "desc" } }, projects: { orderBy: { createdAt: "desc" } } } });
  if (!isNew && !client) notFound();
  return (
    <div className="max-w-4xl">
      <PageHeader title={client?.name ?? "New client"} back={{ href: "/admin/clients", label: "Clients" }} />
      <div className="grid gap-5">
        <Panel>
          <form action={saveClientAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={client?.id ?? ""} />
            <TextField name="name" label="Company" required defaultValue={client?.name} />
            <TextField name="industry" label="Industry" defaultValue={client?.industry ?? ""} />
            <TextField name="size" label="Size" defaultValue={client?.size ?? ""} />
            <TextField name="bin" label="BIN" defaultValue={client?.bin ?? ""} />
            <TextField name="contactName" label="Contact name" defaultValue={client?.contactName ?? ""} />
            <TextField name="contactPhone" label="Contact phone" defaultValue={client?.contactPhone ?? ""} />
            <TextField name="contactEmail" label="Contact email" defaultValue={client?.contactEmail ?? ""} />
            <TextField name="address" label="Address" defaultValue={client?.address ?? ""} />
            <div className="sm:col-span-2"><TextArea name="services" label="Services bought (one per line)" defaultValue={client?.services.join("\n")} /></div>
            <div className="sm:col-span-2"><TextArea name="notes" label="Notes" defaultValue={client?.notes ?? ""} /></div>
            <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save client</SubmitButton>
          </form>
        </Panel>
        {client && (
          <Panel title="Projects">
            {client.projects.length === 0 ? <p className="text-muted">No projects yet.</p> : (
              <ul className="divide-y divide-line">
                {client.projects.map((project) => (
                  <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                    <Link href={`/admin/projects/${project.id}`} className="link">{project.title}</Link>
                    <ProjectStatusTag status={project.status} />
                  </li>
                ))}
              </ul>
            )}
            <Link href={`/admin/projects/new?client=${client.id}`} className="btn btn-secondary btn-sm mt-4">New project</Link>
          </Panel>
        )}
        {client && (
          <Panel title="Documents">
            <form action={uploadClientDocumentAction} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <input type="hidden" name="clientId" value={client.id} />
              <TextField id="doc-name" name="name" label="Document name" />
              <TextField id="doc-file" name="file" type="file" label="File, up to 10 MB" required />
              <SubmitButton pending="Uploading" className="btn btn-secondary">Upload</SubmitButton>
            </form>
            <ul className="mt-4 divide-y divide-line">
              {client.documents.map((document) => (
                <li key={document.id} className="flex flex-wrap justify-between gap-3 py-2">
                  <a className="link" href={`/api/files/${document.fileKey}`}>{document.name}</a>
                  <span className="text-sm text-muted">{formatDate("en", document.createdAt)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}
