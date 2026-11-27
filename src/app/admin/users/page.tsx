import Link from "next/link";
import { updateUserAction } from "@/actions/admin";
import { Empty, PageHeader, Panel } from "@/components/admin-ui";
import { SelectField, TextArea, TextField } from "@/components/forms/field";
import { SubmitButton } from "@/components/forms/submit-button";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/i18n";
import { can, ROLE_LABELS, ROLES } from "@/lib/rbac";
import { requirePermission } from "@/lib/session";

export const metadata = { title: "People" };

const ROLE_OPTIONS = ROLES.map((value) => ({ value, label: ROLE_LABELS[value] }));

const VIEWS = [
  { value: "", label: "Everyone" },
  { value: "STAFF", label: "Staff" },
  { value: "LEARNER", label: "Learners" },
  { value: "CLIENT", label: "Clients" },
];

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const me = await requirePermission("users.view");
  // Managers look people up; only holders of users.manage change roles and profiles.
  const canManage = can(me.role, "users.manage");
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const view = VIEWS.some((row) => row.value === params.role) ? params.role ?? "" : "";
  const where: Prisma.UserWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {}),
    ...(view === "STAFF" ? { role: { in: ["ADMIN", "MANAGER", "TRAINER"] } } : view === "LEARNER" || view === "CLIENT" ? { role: view } : {}),
  };
  const users = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <div className="max-w-4xl space-y-5">
      <PageHeader title="People" />
      <form className="flex flex-wrap gap-2" role="search">
        <label htmlFor="user-q" className="sr-only">Search people</label>
        <input id="user-q" name="q" defaultValue={q} placeholder="Search everyone by name or email" className="input max-w-sm" />
        {view && <input type="hidden" name="role" value={view} />}
        <button type="submit" className="btn btn-secondary">Search</button>
      </form>
      <nav aria-label="Filter people" className="flex flex-wrap gap-2">
        {VIEWS.map((row) => (
          <Link key={row.value} href={row.value ? `/admin/users?role=${row.value}` : "/admin/users"} aria-current={row.value === view ? "page" : undefined} className={`chip ${row.value === view ? "chip-on" : ""}`}>{row.label}</Link>
        ))}
      </nav>
      <p className="text-sm text-muted">{canManage ? "To make someone a trainer or manager, ask them to create an account first, then change their role here. " : ""} {users.length === 50 ? "Showing the newest 50. Search to find anyone else." : ""}</p>
      {users.length === 0 && <Empty>Nobody found.</Empty>}
      <div className="space-y-3">
        {users.map((user) => (
          <Panel key={user.id}>
            <details>
              <summary className="cursor-pointer">
                <span className="font-semibold">{user.name}</span> <span className="tag">{ROLE_LABELS[user.role]}</span>
                <span className="block text-sm text-muted">{user.email}, joined {formatDate("en", user.createdAt)}</span>
              </summary>
              {canManage && <form action={updateUserAction} className="mt-3 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={user.id} />
                <SelectField id={`role-${user.id}`} name="role" label="Role" defaultValue={user.role} options={ROLE_OPTIONS} disabled={user.id === me.id} hint={user.id === me.id ? "You cannot change your own role." : undefined} />
                <TextField id={`h-${user.id}`} name="handle" label="Profile address (for author pages)" defaultValue={user.handle ?? ""} />
                <TextField id={`te-${user.id}`} name="titleEn" label="Title and credentials (English)" defaultValue={user.titleEn ?? ""} />
                <TextField id={`tb-${user.id}`} name="titleBn" label="Title and credentials (Bangla)" defaultValue={user.titleBn ?? ""} />
                <TextArea id={`be-${user.id}`} name="bioEn" label="Short bio (English)" defaultValue={user.bioEn ?? ""} />
                <TextArea id={`bb-${user.id}`} name="bioBn" label="Short bio (Bangla)" defaultValue={user.bioBn ?? ""} />
                <SubmitButton className="btn btn-primary btn-sm justify-self-start">Save</SubmitButton>
              </form>}
            </details>
          </Panel>
        ))}
      </div>
    </div>
  );
}
