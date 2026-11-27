import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PREVIEW } from "@/lib/preview";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Locale } from "@/lib/i18n";
import { can, canAny, isStaffRole, ownOnly, type Permission } from "@/lib/rbac";

export async function getSessionUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  // Read the role from the database, so a demotion takes effect immediately.
  return db.user.findUnique({ where: { id: session.user.id } });
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getSessionUser>>>;

export async function requireUser(locale: Locale, next: string) {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * Signed-in user holding at least one of the permissions, or a redirect. Use it first in every admin page
 * and every staff server action.
 */
export async function requirePermission(permission: Permission | readonly Permission[]) {
  const user = await getSessionUser();
  if (!user) redirect("/en/sign-in?next=/admin");
  const wanted: readonly Permission[] = typeof permission === "string" ? [permission] : permission;
  if (!canAny(user.role, wanted)) {
    // Staff without this permission stay in the portal.
    if (isStaffRole(user.role)) redirect("/admin");
    // In UI preview, offer the demo accounts rather than silently showing the learner dashboard.
    redirect(PREVIEW ? "/en/sign-in?next=/admin&switch=1" : "/en/dashboard");
  }
  return user;
}

export { can };

/** For permissions some roles hold only on their own records: true when this user is limited to their own. */
export const limitedToOwn = (user: SessionUser, permission: Permission) => ownOnly(user.role, permission);

/** Thrown by server actions when the record is not this user's. The message never names the record. */
export class AccessDenied extends Error {
  constructor() {
    super("You do not have access to this record.");
  }
}

/** In an action: stop unless the check passed. */
export function ensure(allowed: boolean): asserts allowed {
  if (!allowed) throw new AccessDenied();
}

/** In a page: show "not found" unless the check passed, so the record's existence is not revealed. */
export function ensureOrNotFound(allowed: boolean): asserts allowed {
  if (!allowed) notFound();
}
