import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { addProjectTaskAction, deleteProjectTaskAction, saveProjectAction, setProjectTaskStatusAction } from "@/actions/admin";
import { dhakaInput, Empty, PageHeader, Panel, PROJECT_STATUSES, ProjectStatusTag, StatTile, TASK_STATUSES } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import { SERVICES } from "@/content/services";
import { db } from "@/lib/db";
import { formatBdt, formatDate } from "@/lib/i18n";
import { isLate, projectBalance, taskProgress } from "@/lib/project-logic";
import { canViewProject } from "@/lib/access";
import { can } from "@/lib/rbac";
import { ensureOrNotFound, limitedToOwn, requirePermission } from "@/lib/session";

const day = (value: Date | null | undefined) => dhakaInput(value).slice(0, 10);

export default async function ProjectDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ client?: string }> }) {
  const me = await requirePermission("projects.view");
  const isAdmin = can(me.role, "projects.manage");
  const { id } = await params;
  const { client: clientFromLink } = await searchParams;
  const isNew = id === "new";
  if (isNew && !isAdmin) redirect("/admin/projects");
  if (!isNew) ensureOrNotFound(await canViewProject(me, id));
  const ownTasksOnly = limitedToOwn(me, "projects.tasks.update");

  const [project, clients, staff] = await Promise.all([
    isNew ? null : db.project.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true } },
        owner: { select: { name: true } },
        tasks: { orderBy: [{ dueOn: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }], include: { assignee: { select: { name: true } } } },
      },
    }),
    db.client.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.user.findMany({ where: { role: { in: ["ADMIN", "MANAGER", "TRAINER"] } }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!isNew && !project) notFound();

  const now = new Date();
  const progress = project ? taskProgress(project.tasks, now) : null;
  const staffOptions = staff.map((person) => ({ value: person.id, label: person.name }));
  const late = project ? isLate({ status: project.status, dueOn: project.dueOn }, now) : false;

  return (
    <div className="max-w-5xl">
      <PageHeader title={project?.title ?? "New project"} back={{ href: "/admin/projects", label: "Projects" }} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
        {project && progress && (
          <>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile label="Status" value={<ProjectStatusTag status={project.status} />} />
              <StatTile label="Deadline" value={project.dueOn ? formatDate("en", project.dueOn) : "Not set"} alert={late} />
              <StatTile label="Tasks done" value={`${progress.done} / ${progress.total}`} />
              {isAdmin && <StatTile label={`Still to collect, of ${formatBdt("en", project.feeBdt)}`} value={formatBdt("en", projectBalance(project))} />}
            </dl>

            <Panel title="Tasks">
              {project.tasks.length === 0 ? <Empty>No tasks yet.</Empty> : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead><tr><th>Task</th><th>Assigned to</th><th>Deadline</th><th>Status</th>{isAdmin && <th><span className="sr-only">Remove</span></th>}</tr></thead>
                    <tbody>
                      {project.tasks.map((task) => (
                        <tr key={task.id}>
                          <td>{task.title}</td>
                          <td>{task.assignee?.name ?? <span className="text-muted">Nobody yet</span>}</td>
                          <td className={isLate(task, now) ? "font-semibold text-warn" : ""}>{task.dueOn ? formatDate("en", task.dueOn) : <span className="font-normal text-muted">Not set</span>}</td>
                          <td>
                            {ownTasksOnly && task.assigneeId !== me.id ? <span className="text-sm">{TASK_STATUSES.find((status) => status.value === task.status)?.label}</span> : <form action={setProjectTaskStatusAction} className="flex items-center gap-2">
                              <input type="hidden" name="id" value={task.id} />
                              <select name="status" defaultValue={task.status} aria-label={`Status of ${task.title}`} className="input min-w-32">
                                {TASK_STATUSES.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                              </select>
                              <SubmitButton className="btn btn-secondary btn-sm">Save</SubmitButton>
                            </form>}
                          </td>
                          {isAdmin && (
                            <td>
                              <form action={deleteProjectTaskAction}>
                                <input type="hidden" name="id" value={task.id} />
                                <SubmitButton className="cursor-pointer text-sm text-warn underline">Remove</SubmitButton>
                              </form>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {isAdmin && (
                <form action={addProjectTaskAction} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
                  <input type="hidden" name="projectId" value={project.id} />
                  <TextField id="task-title" name="title" label="New task" required />
                  <SelectField id="task-assignee" name="assigneeId" label="Assign to" placeholder="Nobody yet" options={staffOptions} />
                  <TextField id="task-due" name="dueOn" type="date" label="Deadline" />
                  <SubmitButton className="btn btn-secondary">Add task</SubmitButton>
                </form>
              )}
            </Panel>
          </>
        )}

        {isAdmin ? (
          clients.length === 0 ? (
            <Empty>A project belongs to a client. <Link href="/admin/clients/new" className="link">Add the client first</Link>.</Empty>
          ) : (
            <Panel title={project ? "Project details" : undefined}>
              <form action={saveProjectAction} className="grid gap-4 sm:grid-cols-2">
                <input type="hidden" name="id" value={project?.id ?? ""} />
                <div className="sm:col-span-2"><TextField name="title" label="Project name" required defaultValue={project?.title} /></div>
                <SelectField name="clientId" label="Client" required defaultValue={project?.clientId ?? clientFromLink ?? ""} placeholder="Choose a client" options={clients.map((client) => ({ value: client.id, label: client.name }))} />
                <SelectField name="service" label="Service" defaultValue={project?.service ?? ""} placeholder="Other" options={SERVICES.map((service) => ({ value: service.title.en, label: service.title.en }))} />
                <SelectField name="status" label="Status" defaultValue={project?.status ?? "PLANNED"} options={PROJECT_STATUSES} />
                <SelectField name="ownerId" label="Owner" defaultValue={project?.ownerId ?? ""} placeholder="Nobody yet" options={staffOptions} />
                <TextField name="startsOn" type="date" label="Start date" defaultValue={day(project?.startsOn)} />
                <TextField name="dueOn" type="date" label="Deadline" defaultValue={day(project?.dueOn)} />
                <TextField name="feeBdt" type="number" min={0} label="Agreed fee (BDT)" defaultValue={project?.feeBdt ?? 0} />
                <TextField name="paidBdt" type="number" min={0} label="Received so far (BDT)" defaultValue={project?.paidBdt ?? 0} />
                <div className="sm:col-span-2"><TextArea name="notes" label="Notes" defaultValue={project?.notes ?? ""} /></div>
                <SubmitButton className="btn btn-primary btn-sm justify-self-start">{project ? "Save project" : "Create project"}</SubmitButton>
              </form>
              {project && <p className="mt-4 text-sm"><Link href={`/admin/clients/${project.clientId}`} className="link">Open {project.client.name}</Link></p>}
            </Panel>
          )
        ) : project && (
          <Panel title="Project details">
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <div><dt className="text-sm text-muted">Client</dt><dd>{project.client.name}</dd></div>
              <div><dt className="text-sm text-muted">Service</dt><dd>{project.service ?? "Other"}</dd></div>
              <div><dt className="text-sm text-muted">Owner</dt><dd>{project.owner?.name ?? "Nobody yet"}</dd></div>
              <div><dt className="text-sm text-muted">Start date</dt><dd>{project.startsOn ? formatDate("en", project.startsOn) : "Not set"}</dd></div>
              {project.notes && <div className="sm:col-span-2"><dt className="text-sm text-muted">Notes</dt><dd>{project.notes}</dd></div>}
            </dl>
          </Panel>
        )}
      </div>
    </div>
  );
}
