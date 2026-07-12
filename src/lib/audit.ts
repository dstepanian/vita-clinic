import { db } from "./db";
import { getSession } from "./session";

/**
 * Append an audit record. Never throws — auditing must not break the
 * action it documents.
 */
export async function audit(
  action: string,
  opts: {
    entity?: string;
    entityId?: string;
    summary?: string;
    /** Override actor (e.g. failed logins have no session). */
    userName?: string;
  } = {}
) {
  try {
    const session = opts.userName ? null : await getSession();
    await db.auditLog.create({
      data: {
        userId: session?.id,
        userName: opts.userName ?? (session ? `${session.name} (${session.username})` : "—"),
        action,
        entity: opts.entity,
        entityId: opts.entityId,
        summary: opts.summary,
      },
    });
  } catch (e) {
    console.error("[audit] failed:", e);
  }
}
