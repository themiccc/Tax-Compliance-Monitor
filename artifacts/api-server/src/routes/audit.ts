import { Router, type IRouter } from "express";
import { db, auditLogsTable } from "@workspace/db";
import { desc, eq, and, count } from "drizzle-orm";
import { ListAuditLogsQueryParams, ListAuditLogsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

export async function logAudit(params: {
  action: string;
  entityType: string;
  entityId: number;
  performedBy: string;
  details?: string;
}) {
  await db.insert(auditLogsTable).values({
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    performedBy: params.performedBy,
    details: params.details ?? null,
  });
}

router.get("/audit-logs", async (req, res): Promise<void> => {
  const parsed = ListAuditLogsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { page, limit, entityId } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageSize = limit ?? 20;

  const whereClause = entityId != null ? eq(auditLogsTable.entityId, entityId) : undefined;

  const [logsResult, countResult] = await Promise.all([
    db.select().from(auditLogsTable)
      .where(whereClause)
      .orderBy(desc(auditLogsTable.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ count: count() }).from(auditLogsTable).where(whereClause),
  ]);

  res.json(ListAuditLogsResponse.parse({
    logs: logsResult.map(l => ({
      id: l.id,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      performedBy: l.performedBy,
      details: l.details,
      createdAt: l.createdAt.toISOString(),
    })),
    total: Number(countResult[0]?.count ?? 0),
    page: page ?? 1,
    limit: pageSize,
  }));
});

export default router;
