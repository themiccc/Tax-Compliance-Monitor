import { db, complianceTable, usersTable, auditLogsTable } from "@workspace/db";
import { count, eq } from "drizzle-orm";
import { createHash } from "crypto";
import { logger } from "./logger";

function hashPassword(password: string): string {
  const salt = "gst_salt_2024";
  return createHash("sha256").update(password + salt).digest("hex");
}

const seedRecords = [
  { businessName: "Infosys Limited", gstin: "29AABCI1681G1ZK", gstType: "IGST", taxPeriod: "Jan 2026", taxableAmount: 1250000, gstAmount: 225000, status: "compliant", complianceScore: 96, dueDate: "2026-02-20", filedDate: "2026-02-18", remarks: "Timely filing, all credits reconciled" },
  { businessName: "Tata Consultancy Services", gstin: "27AAACT2727Q1ZD", gstType: "CGST", taxPeriod: "Jan 2026", taxableAmount: 3800000, gstAmount: 684000, status: "compliant", complianceScore: 98, dueDate: "2026-02-20", filedDate: "2026-02-10", remarks: null },
  { businessName: "Reliance Retail Ltd", gstin: "27AAACR5055K1ZX", gstType: "SGST", taxPeriod: "Dec 2025", taxableAmount: 8500000, gstAmount: 1530000, status: "compliant", complianceScore: 92, dueDate: "2026-01-20", filedDate: "2026-01-18", remarks: "Large taxpayer status" },
  { businessName: "Wipro Technologies", gstin: "29AAACW0867R1ZP", gstType: "IGST", taxPeriod: "Feb 2026", taxableAmount: 980000, gstAmount: 176400, status: "pending", complianceScore: 55, dueDate: "2026-03-20", filedDate: null, remarks: "Filing in progress" },
  { businessName: "HCL Technologies", gstin: "06AABCH2996J1Z6", gstType: "CGST", taxPeriod: "Jan 2026", taxableAmount: 1750000, gstAmount: 315000, status: "pending", complianceScore: 48, dueDate: "2026-02-20", filedDate: null, remarks: null },
  { businessName: "Mahindra & Mahindra", gstin: "27AAACM3025F1ZX", gstType: "IGST", taxPeriod: "Nov 2025", taxableAmount: 6200000, gstAmount: 1116000, status: "non_compliant", complianceScore: 18, dueDate: "2025-12-20", filedDate: null, remarks: "Missed deadline, penalty applicable" },
  { businessName: "Bajaj Auto Limited", gstin: "27AAACB4849M1ZX", gstType: "CGST", taxPeriod: "Dec 2025", taxableAmount: 4100000, gstAmount: 738000, status: "non_compliant", complianceScore: 22, dueDate: "2026-01-20", filedDate: null, remarks: "ITC mismatch detected" },
  { businessName: "Larsen & Toubro Ltd", gstin: "27AAACL0136J1ZH", gstType: "SGST", taxPeriod: "Feb 2026", taxableAmount: 5600000, gstAmount: 1008000, status: "under_review", complianceScore: 63, dueDate: "2026-03-20", filedDate: "2026-03-15", remarks: "Under scrutiny for high credit claims" },
  { businessName: "Adani Enterprises", gstin: "24AAACA9723Q1ZE", gstType: "IGST", taxPeriod: "Jan 2026", taxableAmount: 12000000, gstAmount: 2160000, status: "under_review", complianceScore: 71, dueDate: "2026-02-20", filedDate: "2026-02-19", remarks: "Flagged for review — turnover spike" },
  { businessName: "Hindustan Unilever", gstin: "27AAACH8588E1ZM", gstType: "CGST", taxPeriod: "Feb 2026", taxableAmount: 2300000, gstAmount: 414000, status: "compliant", complianceScore: 95, dueDate: "2026-03-20", filedDate: "2026-03-12", remarks: null },
  { businessName: "ITC Limited", gstin: "19AAACI1602H1ZQ", gstType: "SGST", taxPeriod: "Jan 2026", taxableAmount: 1800000, gstAmount: 324000, status: "compliant", complianceScore: 89, dueDate: "2026-02-20", filedDate: "2026-02-17", remarks: null },
  { businessName: "Sun Pharmaceutical", gstin: "24AAACS2388F1ZH", gstType: "Composite", taxPeriod: "Q3 FY26", taxableAmount: 3200000, gstAmount: 160000, status: "compliant", complianceScore: 94, dueDate: "2026-01-18", filedDate: "2026-01-15", remarks: "Composite scheme taxpayer" },
  { businessName: "Bharat Petroleum Corp", gstin: "27AAACB8099J1Z9", gstType: "IGST", taxPeriod: "Dec 2025", taxableAmount: 45000000, gstAmount: 8100000, status: "compliant", complianceScore: 97, dueDate: "2026-01-20", filedDate: "2026-01-08", remarks: "Large taxpayer, monthly filer" },
  { businessName: "Godrej Industries", gstin: "27AAACG0226M1Z5", gstType: "CGST", taxPeriod: "Feb 2026", taxableAmount: 890000, gstAmount: 160200, status: "pending", complianceScore: 52, dueDate: "2026-03-20", filedDate: null, remarks: null },
  { businessName: "Kotak Mahindra Bank", gstin: "27AAACK3290J1ZB", gstType: "SGST", taxPeriod: "Jan 2026", taxableAmount: 2100000, gstAmount: 378000, status: "compliant", complianceScore: 91, dueDate: "2026-02-20", filedDate: "2026-02-14", remarks: "Banking & financial services" },
  { businessName: "HDFC Bank Limited", gstin: "22AAACH2702H1ZJ", gstType: "IGST", taxPeriod: "Feb 2026", taxableAmount: 3500000, gstAmount: 630000, status: "compliant", complianceScore: 99, dueDate: "2026-03-20", filedDate: "2026-03-05", remarks: "Model taxpayer" },
  { businessName: "Zomato Limited", gstin: "06AABCZ0148N1ZX", gstType: "CGST", taxPeriod: "Jan 2026", taxableAmount: 420000, gstAmount: 75600, status: "non_compliant", complianceScore: 25, dueDate: "2026-02-20", filedDate: null, remarks: "TCS compliance gap identified" },
  { businessName: "Swiggy (Bundl Tech)", gstin: "29AABCB7575C1ZP", gstType: "IGST", taxPeriod: "Dec 2025", taxableAmount: 380000, gstAmount: 68400, status: "under_review", complianceScore: 67, dueDate: "2026-01-20", filedDate: "2026-01-18", remarks: "Platform economy review" },
  { businessName: "Nykaa E-Retail", gstin: "29AABCN5261R1ZH", gstType: "SGST", taxPeriod: "Feb 2026", taxableAmount: 650000, gstAmount: 117000, status: "pending", complianceScore: 44, dueDate: "2026-03-20", filedDate: null, remarks: null },
  { businessName: "PolicyBazaar (PB Fintech)", gstin: "06AABCP7645B1ZK", gstType: "CGST", taxPeriod: "Jan 2026", taxableAmount: 290000, gstAmount: 52200, status: "compliant", complianceScore: 88, dueDate: "2026-02-20", filedDate: "2026-02-16", remarks: "Insurance services — exempt/taxable split" },
  { businessName: "Meesho Network", gstin: "29AABCM1742G1Z5", gstType: "IGST", taxPeriod: "Jan 2026", taxableAmount: 510000, gstAmount: 91800, status: "non_compliant", complianceScore: 19, dueDate: "2026-02-20", filedDate: null, remarks: "Social commerce — TCS default" },
  { businessName: "Razorpay Software", gstin: "29AAECR6989E1ZF", gstType: "CGST", taxPeriod: "Feb 2026", taxableAmount: 720000, gstAmount: 129600, status: "compliant", complianceScore: 93, dueDate: "2026-03-20", filedDate: "2026-03-10", remarks: null },
  { businessName: "PhonePe Private Ltd", gstin: "29AABCP1024G1ZR", gstType: "SGST", taxPeriod: "Jan 2026", taxableAmount: 880000, gstAmount: 158400, status: "compliant", complianceScore: 90, dueDate: "2026-02-20", filedDate: "2026-02-13", remarks: "Payment aggregator" },
  { businessName: "Ola Electric Mobility", gstin: "29AABCO0983J1ZT", gstType: "IGST", taxPeriod: "Dec 2025", taxableAmount: 1100000, gstAmount: 198000, status: "under_review", complianceScore: 58, dueDate: "2026-01-20", filedDate: "2026-01-19", remarks: "EV subsidy and GST intersection — review" },
  { businessName: "Dream Sports (Dream11)", gstin: "27AABCD2350N1ZM", gstType: "CGST", taxPeriod: "Feb 2026", taxableAmount: 2800000, gstAmount: 784000, status: "non_compliant", complianceScore: 12, dueDate: "2026-03-20", filedDate: null, remarks: "28% GST on online gaming — disputed amount" },
  { businessName: "Zepto Commerce", gstin: "29AABCZ2071P1Z8", gstType: "SGST", taxPeriod: "Jan 2026", taxableAmount: 340000, gstAmount: 61200, status: "pending", complianceScore: 46, dueDate: "2026-02-20", filedDate: null, remarks: "Quick commerce startup" },
  { businessName: "Vedanta Resources", gstin: "29AABCV1803F1ZT", gstType: "IGST", taxPeriod: "Nov 2025", taxableAmount: 18000000, gstAmount: 3240000, status: "compliant", complianceScore: 87, dueDate: "2025-12-20", filedDate: "2025-12-15", remarks: "Mining & metals sector" },
  { businessName: "JSW Steel Limited", gstin: "27AAABJ4286Q1ZR", gstType: "CGST", taxPeriod: "Feb 2026", taxableAmount: 7500000, gstAmount: 1350000, status: "compliant", complianceScore: 94, dueDate: "2026-03-20", filedDate: "2026-03-08", remarks: null },
  { businessName: "Dabur India Limited", gstin: "09AAACD2859G1ZB", gstType: "SGST", taxPeriod: "Jan 2026", taxableAmount: 1600000, gstAmount: 288000, status: "pending", complianceScore: 50, dueDate: "2026-02-20", filedDate: null, remarks: "Ayurvedic products — mixed rate complexity" },
  { businessName: "Marico Industries", gstin: "27AAACM1244A1ZD", gstType: "IGST", taxPeriod: "Dec 2025", taxableAmount: 1350000, gstAmount: 243000, status: "compliant", complianceScore: 91, dueDate: "2026-01-20", filedDate: "2026-01-12", remarks: null },
];

export async function seedDatabase() {
  const [existing] = await db.select({ cnt: count() }).from(complianceTable);
  if (Number(existing?.cnt ?? 0) > 0) {
    logger.info("Database already seeded, skipping");
    return;
  }

  logger.info("Seeding database...");

  // Seed admin user
  await db.insert(usersTable).values({
    name: "Admin User",
    email: "admin@gstmonitor.in",
    passwordHash: hashPassword("admin123"),
    role: "admin",
  }).onConflictDoNothing();

  // Seed demo user
  await db.insert(usersTable).values({
    name: "Demo Analyst",
    email: "demo@gstmonitor.in",
    passwordHash: hashPassword("demo123"),
    role: "user",
  }).onConflictDoNothing();

  // Seed compliance records
  for (const rec of seedRecords) {
    const [inserted] = await db.insert(complianceTable).values({
      businessName: rec.businessName,
      gstin: rec.gstin,
      gstType: rec.gstType,
      taxPeriod: rec.taxPeriod,
      taxableAmount: String(rec.taxableAmount),
      gstAmount: String(rec.gstAmount),
      totalAmount: String(rec.taxableAmount + rec.gstAmount),
      status: rec.status,
      complianceScore: rec.complianceScore,
      dueDate: rec.dueDate,
      filedDate: rec.filedDate ?? null,
      remarks: rec.remarks ?? null,
    }).returning();

    await db.insert(auditLogsTable).values({
      action: "created",
      entityType: "compliance",
      entityId: inserted.id,
      performedBy: "system@seed",
      details: `Seeded record for ${rec.businessName}`,
    });
  }

  logger.info(`Seeded ${seedRecords.length} compliance records`);
}
