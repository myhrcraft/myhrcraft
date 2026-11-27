import Link from "next/link";
import { Empty, PageHeader, Panel, ProjectStatusTag, StatTile } from "@/components/admin-ui";
import { db } from "@/lib/db";
import { formatBdt, formatDate, formatNumber } from "@/lib/i18n";
import { isLate, projectBalance, sortProjects, taskProgress } from "@/lib/project-logic";
import { can } from "@/lib/rbac";
import { limitedToOwn, requirePermission } from "@/lib/session";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const me = await requirePermission("projects.view");
  const isAdmin = can(me.role, "projects.manage");
  const now = new Date();
  const [rows, myTasks] = await Promise.all([
    db.project.findMany({
      // Trainers see only projects with a task assigned to them.
      where: limitedToOwn(me, "projects.view") ? { tasks: { some: { assigneeId: me.id } } } : {},
      include: { client: { select: { name: true } }, owner: { select: { name: true } }, tasks: { select: { status: true, dueOn: true } } },
    }),
    db.projectTask.findMany({
      where: { assigneeId: me.id, status: { not: "DONE" } },
      orderBy: { dueOn: { sort: "asc", nulls: "last" } },
      take: 8,
      include: { project: { select: { id: true, title: true } } },
    }),
  ]);
  const projects = sortProjects(rows);
  const open = projects.filter((project) => project.status !== "DONE");
  const lateTasks = open.reduce((sum, project) => sum + taskProgress(project.tasks, now).late, 0);
  const lateProjects = projects.filter((project) => isLate({ status: project.status, dueOn: project.dueOn }, now)).length;
  const toCollect = projects.reduce((sum, project) => sum + projectBalance(project), 0);

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader title="Projects and audits" action={isAdmin ? <Link href="/admin/projects/new" className="btn btn-primary btn-sm">New project</Link> : undefined} />
      {projects.length === 0 ? (
        <Empty>No projects yet. Add one when a client signs a consultancy proposal or an audit.</Empty>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatTile label="Active projects" value={formatNumber("en", projects.filter((project) => project.status === "ACTIVE").length)} />
            <StatTile label="Projects past deadline" value={formatNumber("en", lateProjects)} alert={lateProjects > 0} />
            <StatTile label="Tasks past deadline" value={formatNumber("en", lateTasks)} alert={lateTasks > 0} />
            {isAdmin && <StatTile label="Still to collect" value={formatBdt("en", toCollect)} href="/admin/finance" />}
          </dl>

          {myTasks.length > 0 && (
            <Panel title="My open tasks">
              <ul className="divide-y divide-line">
                {myTasks.map((task) => (
                  <li key={task.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                    <span>{task.title} <Link href={`/admin/projects/${task.project.id}`} className="link text-sm">{task.project.title}</Link></span>
                    {task.dueOn && <span className={`text-sm ${isLate(task, now) ? "font-semibold text-warn" : "text-muted"}`}>{formatDate("en", task.dueOn)}</span>}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <div className="card table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Owner</th>
                  <th>Deadline</th>
                  <th className="text-end">Tasks done</th>
                  {isAdmin && <th className="text-end">Balance</th>}
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const progress = taskProgress(project.tasks, now);
                  const late = isLate({ status: project.status, dueOn: project.dueOn }, now);
                  return (
                    <tr key={project.id}>
                      <td>
                        <Link href={`/admin/projects/${project.id}`} className="link">{project.title}</Link>
                        <span className="block text-sm text-muted">{project.client.name}{project.service ? `, ${project.service}` : ""}</span>
                      </td>
                      <td><ProjectStatusTag status={project.status} /></td>
                      <td>{project.owner?.name ?? <span className="text-muted">Nobody yet</span>}</td>
                      <td className={late ? "font-semibold text-warn" : ""}>{project.dueOn ? formatDate("en", project.dueOn) : <span className="font-normal text-muted">Not set</span>}</td>
                      <td className="text-end tabular-nums">
                        {progress.done} / {progress.total}
                        {progress.late > 0 && <span className="block text-sm font-semibold text-warn">{progress.late} late</span>}
                      </td>
                      {isAdmin && <td className="text-end tabular-nums">{formatBdt("en", projectBalance(project))}</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
