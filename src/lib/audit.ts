import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Records a sensitive staff action. The audit trail must not block the action itself, so a failure to
 * write is logged and swallowed.
 */
export async function audit(
  actorId: string,
  action: string,
  target?: { type: string; id: string },
  detail?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    await db.auditLog.create({ data: { actorId, action, targetType: target?.type, targetId: target?.id, detail } });
  } catch (error) {
    console.error("[audit] could not record", action, error);
  }
}
