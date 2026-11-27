// Role-based access control: the one table of who may do what.
// Pure and free of server imports, so the interface can hide what a role cannot use.
// Hiding is a convenience only. Every page, action and route checks again on the server.
import type { Role } from "@/generated/prisma/client";

export const ROLES = ["ADMIN", "MANAGER", "TRAINER", "CLIENT", "LEARNER"] as const satisfies readonly Role[];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  TRAINER: "Trainer",
  CLIENT: "Client",
  LEARNER: "Learner",
};

const A = "ADMIN";
const M = "MANAGER";
const T = "TRAINER";

/**
 * Permission → the roles that hold it. Where a trainer holds a permission marked "own",
 * the server also checks that the course, batch, project task or submission is theirs.
 */
export const PERMISSIONS = {
  "portal.access": [A, M, T],
  "dashboard.money": [A],

  "leads.manage": [A, M],
  "slots.manage": [A, M],
  "clients.manage": [A, M],
  "files.clients": [A, M],

  "projects.view": [A, M, T], // trainer: only projects with a task assigned to them
  "projects.manage": [A, M],
  "projects.tasks.update": [A, M, T], // trainer: own tasks only
  "trainers.manage": [A],

  "courses.view": [A, M, T], // trainer: own courses only
  "courses.create": [A], // course record, price, publishing, trainer
  "courses.content.any": [A], // modules and lessons of any course, deleting lessons
  "courses.content.own": [T],
  "learn.preview.any": [A, M], // open any course without enrolling; trainers can open their own

  "work.grade": [A, T], // trainer: assignments in own courses, and their files
  "reviews.moderate": [A, M],
  "questions.manage": [A, T],
  "exams.view": [A, M, T],
  "exams.manage": [A],
  "certificates.view": [A, M, T],
  "certificates.manage": [A],
  "certificates.download.any": [A, M, T],
  "challenge.content": [A, T],
  "challenge.assess": [A, T], // 30-Day tasks and capstones, and their files

  "batches.view": [A, M, T], // trainer: own batches only
  "batches.manage": [A, M],
  "batches.attendance": [A, M, T], // trainer: own batches only
  "batches.checkin": [A, M, T],

  "blog.manage": [A, M, T],
  "content.manage": [A],

  "orders.view": [A, M],
  "payments.confirm": [A, M],
  "refunds.decide": [A],
  "coupons.manage": [A],
  "finance.view": [A],

  "users.view": [A, M],
  "users.manage": [A],
  "audit.view": [A],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

/**
 * Roles that hold a permission only for their own records. The server narrows the query or checks the
 * record's owner for these. A role listed here must also hold the permission in PERMISSIONS.
 */
export const OWN_ONLY: Partial<Record<Permission, readonly Role[]>> = {
  "courses.view": [T],
  "projects.view": [T],
  "projects.tasks.update": [T],
  "work.grade": [T],
  "batches.view": [T],
  "batches.attendance": [T],
};

/** True when this role may use the permission on its own records only. */
export function ownOnly(role: string | null | undefined, permission: Permission): boolean {
  return isRole(role) && (OWN_ONLY[permission] ?? []).includes(role);
}

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

/** Accepts anything, so client code can pass a role string from the session safely. */
export function can(role: string | null | undefined, permission: Permission): boolean {
  return isRole(role) && (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

export function canAny(role: string | null | undefined, permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(role, permission));
}

export function permissionsFor(role: Role): Permission[] {
  return (Object.keys(PERMISSIONS) as Permission[]).filter((permission) => can(role, permission));
}

/** Staff are the roles that reach the operations portal. */
export const isStaffRole = (role: string | null | undefined) => can(role, "portal.access");
