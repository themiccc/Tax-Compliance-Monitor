import { Router, type IRouter } from "express";
import { db, complianceTable } from "@workspace/db";
import { eq, count, avg, sum, and, lt, isNull, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/stats/dashboard", async (_req, res): Promise<void> => {
  const now = new Date().toISOString().slice(0, 10);

  const [rows] = await db.select({
    total: count(),
    avgScore: avg(complianceTable.complianceScore),
    totalTax: sum(complianceTable.gstAmount),
  }).from(complianceTable).where(eq(complianceTable.isDeleted, false));

  const byStatus = await db.select({
    status: complianceTable.status,
    cnt: count(),
  }).from(complianceTable)
    .where(eq(complianceTable.isDeleted, false))
    .groupBy(complianceTable.status);

  const statusMap: Record<string, number> = {};
  for (const r of byStatus) statusMap[r.status] = Number(r.cnt);

  const overdueRows = await db.select({ cnt: count() })
    .from(complianceTable)
    .where(
      and(
        eq(complianceTable.isDeleted, false),
        eq(complianceTable.status, "non_compliant"),
        sql`${complianceTable.dueDate} < ${now}`,
      )
    );

  res.json({
    total: Number(rows?.total ?? 0),
    compliant: statusMap["compliant"] ?? 0,
    nonCompliant: statusMap["non_compliant"] ?? 0,
    pending: statusMap["pending"] ?? 0,
    underReview: statusMap["under_review"] ?? 0,
    avgScore: parseFloat(String(rows?.avgScore ?? 0)).toFixed(1),
    totalTaxAmount: parseFloat(String(rows?.totalTax ?? 0)),
    overdueCount: Number(overdueRows[0]?.cnt ?? 0),
  });
});

router.get("/stats/by-status", async (_req, res): Promise<void> => {
  const rows = await db.select({
    status: complianceTable.status,
    cnt: count(),
  }).from(complianceTable)
    .where(eq(complianceTable.isDeleted, false))
    .groupBy(complianceTable.status);

  res.json(rows.map(r => ({ status: r.status, count: Number(r.cnt) })));
});

router.get("/stats/by-gst-type", async (_req, res): Promise<void> => {
  const rows = await db.select({
    gstType: complianceTable.gstType,
    cnt: count(),
  }).from(complianceTable)
    .where(eq(complianceTable.isDeleted, false))
    .groupBy(complianceTable.gstType);

  res.json(rows.map(r => ({ gstType: r.gstType, count: Number(r.cnt) })));
});

router.get("/stats/monthly-trend", async (_req, res): Promise<void> => {
  const rows = await db.select({
    month: sql<string>`TO_CHAR(${complianceTable.createdAt}, 'YYYY-MM')`,
    status: complianceTable.status,
    cnt: count(),
  }).from(complianceTable)
    .where(and(
      eq(complianceTable.isDeleted, false),
      sql`${complianceTable.createdAt} >= NOW() - INTERVAL '6 months'`
    ))
    .groupBy(sql`TO_CHAR(${complianceTable.createdAt}, 'YYYY-MM')`, complianceTable.status)
    .orderBy(sql`TO_CHAR(${complianceTable.createdAt}, 'YYYY-MM')`);

  const monthMap: Record<string, { month: string; compliant: number; nonCompliant: number; pending: number }> = {};
  for (const r of rows) {
    if (!monthMap[r.month]) {
      monthMap[r.month] = { month: r.month, compliant: 0, nonCompliant: 0, pending: 0 };
    }
    if (r.status === "compliant") monthMap[r.month].compliant = Number(r.cnt);
    else if (r.status === "non_compliant") monthMap[r.month].nonCompliant = Number(r.cnt);
    else if (r.status === "pending") monthMap[r.month].pending = Number(r.cnt);
  }

  res.json(Object.values(monthMap));
});

router.get("/stats/recent-activity", async (_req, res): Promise<void> => {
  const rows = await db.select().from(complianceTable)
    .where(eq(complianceTable.isDeleted, false))
    .orderBy(sql`${complianceTable.updatedAt} DESC`)
    .limit(10);

  res.json(rows.map(r => ({
    id: r.id,
    action: "updated",
    businessName: r.businessName,
    status: r.status,
    timestamp: r.updatedAt.toISOString(),
  })));
});

export default router;
