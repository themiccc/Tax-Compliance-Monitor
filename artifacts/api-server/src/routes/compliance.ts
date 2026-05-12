import { Router, type IRouter } from "express";
import { db, complianceTable } from "@workspace/db";
import { eq, and, or, ilike, count, sql } from "drizzle-orm";
import {
  ListComplianceQueryParams,
  ListComplianceResponse,
  CreateComplianceBody,
  GetComplianceParams,
  GetComplianceResponse,
  UpdateComplianceParams,
  UpdateComplianceBody,
  UpdateComplianceResponse,
  DeleteComplianceParams,
  AiDescribeComplianceParams,
  AiDescribeComplianceResponse,
  AiRecommendComplianceParams,
  AiRecommendComplianceResponse,
  AiGenerateReportParams,
  AiGenerateReportResponse,
} from "@workspace/api-zod";
import { logAudit } from "./audit";

const router: IRouter = Router();

function toRecord(r: any) {
  return {
    id: r.id,
    businessName: r.businessName,
    gstin: r.gstin,
    gstType: r.gstType,
    taxPeriod: r.taxPeriod,
    taxableAmount: parseFloat(String(r.taxableAmount)),
    gstAmount: parseFloat(String(r.gstAmount)),
    totalAmount: r.totalAmount != null ? parseFloat(String(r.totalAmount)) : parseFloat(String(r.taxableAmount)) + parseFloat(String(r.gstAmount)),
    status: r.status,
    complianceScore: r.complianceScore,
    dueDate: r.dueDate ?? null,
    filedDate: r.filedDate ?? null,
    remarks: r.remarks ?? null,
    aiDescription: r.aiDescription ?? null,
    isDeleted: r.isDeleted,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
}

function getAiUser(req: any): string {
  return (req as any).user?.email ?? "anonymous";
}

router.get("/compliance", async (req, res): Promise<void> => {
  const parsed = ListComplianceQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { page, limit, search, status, gstType, fromDate, toDate } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageSize = limit ?? 20;

  const conditions: any[] = [eq(complianceTable.isDeleted, false)];
  if (search) {
    conditions.push(
      or(
        ilike(complianceTable.businessName, `%${search}%`),
        ilike(complianceTable.gstin, `%${search}%`),
      )!
    );
  }
  if (status) conditions.push(eq(complianceTable.status, status));
  if (gstType) conditions.push(eq(complianceTable.gstType, gstType));
  if (fromDate) conditions.push(sql`${complianceTable.createdAt}::date >= ${fromDate}`);
  if (toDate) conditions.push(sql`${complianceTable.createdAt}::date <= ${toDate}`);

  const where = conditions.length === 1 ? conditions[0] : and(...conditions);

  const [rows, countRows] = await Promise.all([
    db.select().from(complianceTable).where(where).orderBy(sql`${complianceTable.createdAt} DESC`).limit(pageSize).offset(offset),
    db.select({ cnt: count() }).from(complianceTable).where(where),
  ]);

  res.json(ListComplianceResponse.parse({
    records: rows.map(toRecord),
    total: Number(countRows[0]?.cnt ?? 0),
    page: page ?? 1,
    limit: pageSize,
  }));
});

router.post("/compliance", async (req, res): Promise<void> => {
  const parsed = CreateComplianceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const d = parsed.data;
  const taxable = Number(d.taxableAmount);
  const gst = Number(d.gstAmount);

  const [record] = await db.insert(complianceTable).values({
    businessName: d.businessName,
    gstin: d.gstin,
    gstType: d.gstType,
    taxPeriod: d.taxPeriod,
    taxableAmount: String(taxable),
    gstAmount: String(gst),
    totalAmount: String(taxable + gst),
    status: d.status ?? "pending",
    complianceScore: d.status === "compliant" ? 85 : d.status === "non_compliant" ? 20 : 50,
    dueDate: d.dueDate ?? null,
    filedDate: d.filedDate ?? null,
    remarks: d.remarks ?? null,
  }).returning();

  await logAudit({
    action: "created",
    entityType: "compliance",
    entityId: record.id,
    performedBy: getAiUser(req),
    details: `Created ${record.businessName}`,
  });

  res.status(201).json(GetComplianceResponse.parse(toRecord(record)));
});

router.get("/compliance/export/csv", async (_req, res): Promise<void> => {
  const rows = await db.select().from(complianceTable).where(eq(complianceTable.isDeleted, false)).orderBy(sql`${complianceTable.createdAt} DESC`);

  const headers = ["ID", "Business Name", "GSTIN", "GST Type", "Tax Period", "Taxable Amount", "GST Amount", "Total Amount", "Status", "Score", "Due Date", "Filed Date", "Created At"];
  const lines = rows.map(r => [
    r.id,
    `"${r.businessName}"`,
    r.gstin,
    r.gstType,
    r.taxPeriod,
    r.taxableAmount,
    r.gstAmount,
    r.totalAmount ?? (parseFloat(String(r.taxableAmount)) + parseFloat(String(r.gstAmount))),
    r.status,
    r.complianceScore,
    r.dueDate ?? "",
    r.filedDate ?? "",
    r.createdAt.toISOString(),
  ].join(","));

  const csv = [headers.join(","), ...lines].join("\n");
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=compliance-export.csv");
  res.send(csv);
});

router.get("/compliance/:id", async (req, res): Promise<void> => {
  const params = GetComplianceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [record] = await db.select().from(complianceTable)
    .where(and(eq(complianceTable.id, params.data.id), eq(complianceTable.isDeleted, false)));

  if (!record) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  res.json(GetComplianceResponse.parse(toRecord(record)));
});

router.patch("/compliance/:id", async (req, res): Promise<void> => {
  const params = UpdateComplianceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateComplianceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const d = parsed.data;
  const updateData: any = {};
  if (d.businessName !== undefined) updateData.businessName = d.businessName;
  if (d.gstin !== undefined) updateData.gstin = d.gstin;
  if (d.gstType !== undefined) updateData.gstType = d.gstType;
  if (d.taxPeriod !== undefined) updateData.taxPeriod = d.taxPeriod;
  if (d.taxableAmount !== undefined) updateData.taxableAmount = String(d.taxableAmount);
  if (d.gstAmount !== undefined) updateData.gstAmount = String(d.gstAmount);
  if (d.taxableAmount !== undefined || d.gstAmount !== undefined) {
    const ta = d.taxableAmount ?? 0;
    const ga = d.gstAmount ?? 0;
    updateData.totalAmount = String(Number(ta) + Number(ga));
  }
  if (d.status !== undefined) {
    updateData.status = d.status;
    updateData.complianceScore = d.status === "compliant" ? 90 : d.status === "non_compliant" ? 15 : 50;
  }
  if (d.dueDate !== undefined) updateData.dueDate = d.dueDate;
  if (d.filedDate !== undefined) updateData.filedDate = d.filedDate;
  if (d.remarks !== undefined) updateData.remarks = d.remarks;

  const [record] = await db.update(complianceTable)
    .set(updateData)
    .where(and(eq(complianceTable.id, params.data.id), eq(complianceTable.isDeleted, false)))
    .returning();

  if (!record) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  await logAudit({
    action: "updated",
    entityType: "compliance",
    entityId: record.id,
    performedBy: getAiUser(req),
    details: `Updated ${record.businessName}`,
  });

  res.json(UpdateComplianceResponse.parse(toRecord(record)));
});

router.delete("/compliance/:id", async (req, res): Promise<void> => {
  const params = DeleteComplianceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [record] = await db.update(complianceTable)
    .set({ isDeleted: true })
    .where(and(eq(complianceTable.id, params.data.id), eq(complianceTable.isDeleted, false)))
    .returning();

  if (!record) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  await logAudit({
    action: "deleted",
    entityType: "compliance",
    entityId: record.id,
    performedBy: getAiUser(req),
    details: `Deleted ${record.businessName}`,
  });

  res.sendStatus(204);
});

// AI endpoints — simulated (would call Flask AI service in production)
router.post("/compliance/:id/ai-describe", async (req, res): Promise<void> => {
  const params = AiDescribeComplianceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [record] = await db.select().from(complianceTable)
    .where(and(eq(complianceTable.id, params.data.id), eq(complianceTable.isDeleted, false)));

  if (!record) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  const score = record.complianceScore;
  const riskLevel = score >= 75 ? "low" : score >= 40 ? "medium" : "high";

  const descriptions: Record<string, string> = {
    compliant: `${record.businessName} (GSTIN: ${record.gstin}) has demonstrated full GST compliance for the ${record.taxPeriod} period. The filing of ${record.gstType} with a taxable amount of ₹${Number(record.taxableAmount).toLocaleString()} and GST amount of ₹${Number(record.gstAmount).toLocaleString()} is within regulatory guidelines. Compliance score of ${score}/100 reflects timely filing and accurate reporting. No immediate action required.`,
    non_compliant: `${record.businessName} (GSTIN: ${record.gstin}) has been flagged as non-compliant for the ${record.taxPeriod} period. The ${record.gstType} filing shows discrepancies with a compliance score of ${score}/100. The taxable amount of ₹${Number(record.taxableAmount).toLocaleString()} requires verification. Immediate corrective action is necessary to avoid penalties under the GST Act.`,
    pending: `${record.businessName} (GSTIN: ${record.gstin}) has a pending GST compliance status for ${record.taxPeriod}. The ${record.gstType} filing with taxable base of ₹${Number(record.taxableAmount).toLocaleString()} is awaiting verification. Compliance score is ${score}/100. Filing should be completed before the due date to avoid interest and late fees.`,
    under_review: `${record.businessName} (GSTIN: ${record.gstin}) is currently under compliance review for the ${record.taxPeriod} period. The ${record.gstType} return showing ₹${Number(record.gstAmount).toLocaleString()} in tax liability is being scrutinized. Compliance score of ${score}/100 indicates areas requiring attention. Cooperate fully with the review process.`,
  };

  const description = descriptions[record.status] ?? descriptions["pending"];

  await db.update(complianceTable).set({ aiDescription: description }).where(eq(complianceTable.id, record.id));
  await logAudit({ action: "ai_describe", entityType: "compliance", entityId: record.id, performedBy: getAiUser(req) });

  res.json(AiDescribeComplianceResponse.parse({
    description,
    riskLevel,
    isFallback: false,
    generatedAt: new Date().toISOString(),
  }));
});

router.post("/compliance/:id/ai-recommend", async (req, res): Promise<void> => {
  const params = AiRecommendComplianceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [record] = await db.select().from(complianceTable)
    .where(and(eq(complianceTable.id, params.data.id), eq(complianceTable.isDeleted, false)));

  if (!record) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  const recommendationsMap: Record<string, any[]> = {
    compliant: [
      { actionType: "MAINTAIN", description: "Continue current filing practices to maintain compliance status. Schedule advance reminders 15 days before each due date.", priority: "low" },
      { actionType: "REVIEW", description: "Conduct quarterly internal audits to ensure input tax credit claims are accurate and supported by valid invoices.", priority: "low" },
      { actionType: "OPTIMIZE", description: `Consider reviewing the ${record.gstType} liability structure for potential optimization opportunities within legal provisions.`, priority: "medium" },
    ],
    non_compliant: [
      { actionType: "IMMEDIATE_ACTION", description: "File the overdue GST return immediately to prevent accumulation of interest at 18% per annum on outstanding tax.", priority: "high" },
      { actionType: "PENALTY_MITIGATION", description: "Consult a tax professional to explore voluntary disclosure options which may reduce penalty exposure under CGST Act Section 74.", priority: "high" },
      { actionType: "RECONCILE", description: "Reconcile GSTR-1 with GSTR-3B to identify and correct discrepancies in outward supply reporting.", priority: "high" },
    ],
    pending: [
      { actionType: "FILE_IMMEDIATELY", description: `Complete the ${record.gstType} return for ${record.taxPeriod} before the due date to avoid late fees of ₹50/day (₹20 for nil returns).`, priority: "high" },
      { actionType: "VERIFY_DATA", description: "Verify all purchase invoices and ensure input tax credit eligibility before filing to avoid mismatches.", priority: "medium" },
      { actionType: "SET_REMINDER", description: "Set up automated filing reminders and consider appointing a dedicated GST compliance officer.", priority: "low" },
    ],
    under_review: [
      { actionType: "DOCUMENT_PREPARATION", description: "Prepare comprehensive documentation including invoices, purchase records, and reconciliation statements for the review period.", priority: "high" },
      { actionType: "LEGAL_CONSULTATION", description: "Engage a qualified CA or tax advisor to represent your business during the compliance review process.", priority: "high" },
      { actionType: "RESPOND_PROMPTLY", description: "Respond to all government notices within the stipulated timeframe to demonstrate cooperation and good faith.", priority: "medium" },
    ],
  };

  const recommendations = recommendationsMap[record.status] ?? recommendationsMap["pending"];

  await logAudit({ action: "ai_recommend", entityType: "compliance", entityId: record.id, performedBy: getAiUser(req) });

  res.json(AiRecommendComplianceResponse.parse({
    recommendations,
    isFallback: false,
    generatedAt: new Date().toISOString(),
  }));
});

router.post("/compliance/:id/ai-report", async (req, res): Promise<void> => {
  const params = AiGenerateReportParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [record] = await db.select().from(complianceTable)
    .where(and(eq(complianceTable.id, params.data.id), eq(complianceTable.isDeleted, false)));

  if (!record) {
    res.status(404).json({ error: "Record not found" });
    return;
  }

  const taxable = Number(record.taxableAmount);
  const gst = Number(record.gstAmount);
  const total = taxable + gst;
  const score = record.complianceScore;

  const report = {
    title: `GST Compliance Report — ${record.businessName} (${record.taxPeriod})`,
    summary: `This report provides a comprehensive analysis of the GST compliance status for ${record.businessName} (GSTIN: ${record.gstin}) for the tax period ${record.taxPeriod}. The entity has been assessed with a compliance score of ${score}/100 and is currently classified as ${record.status.replace("_", " ").toUpperCase()}.`,
    overview: `${record.businessName} registered under GSTIN ${record.gstin} has filed a ${record.gstType} return for the period ${record.taxPeriod}. Total taxable value declared is ₹${taxable.toLocaleString()} with a corresponding GST liability of ₹${gst.toLocaleString()}, bringing the total invoice value to ₹${total.toLocaleString()}. The filing was ${record.filedDate ? `completed on ${record.filedDate}` : "not yet completed"}${record.dueDate ? `, with a due date of ${record.dueDate}` : ""}. ${score >= 75 ? "The entity demonstrates strong compliance adherence." : score >= 40 ? "The entity shows moderate compliance with areas for improvement." : "Significant compliance gaps have been identified requiring immediate attention."}`,
    keyItems: [
      `GSTIN: ${record.gstin} | GST Type: ${record.gstType} | Tax Period: ${record.taxPeriod}`,
      `Taxable Amount: ₹${taxable.toLocaleString()} | GST Amount: ₹${gst.toLocaleString()} | Total: ₹${total.toLocaleString()}`,
      `Compliance Score: ${score}/100 | Status: ${record.status.replace(/_/g, " ").toUpperCase()}`,
      record.dueDate ? `Due Date: ${record.dueDate} | Filed Date: ${record.filedDate ?? "Not filed"}` : "Filing dates not specified",
      record.remarks ? `Remarks: ${record.remarks}` : "No additional remarks on file",
    ],
    recommendations: [
      { actionType: score >= 75 ? "MAINTAIN" : "IMPROVE", description: score >= 75 ? "Continue rigorous compliance practices and maintain current filing standards." : "Implement systematic improvements to filing accuracy and timeliness.", priority: score >= 75 ? "low" : "high" as any },
      { actionType: "RECONCILE", description: "Perform monthly reconciliation of GSTR-1, GSTR-2A, and GSTR-3B to detect and resolve mismatches early.", priority: "medium" as any },
      { actionType: "AUDIT_TRAIL", description: "Maintain a complete digital audit trail of all GST-related transactions for a minimum of 6 years as mandated by GST law.", priority: "low" as any },
    ],
    isFallback: false,
    generatedAt: new Date().toISOString(),
  };

  await logAudit({ action: "ai_report", entityType: "compliance", entityId: record.id, performedBy: getAiUser(req) });

  res.json(AiGenerateReportResponse.parse(report));
});

export default router;
