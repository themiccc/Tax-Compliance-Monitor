import { pgTable, serial, text, timestamp, integer, numeric, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const complianceTable = pgTable("compliance_records", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull(),
  gstin: text("gstin").notNull(),
  gstType: text("gst_type").notNull(),
  taxPeriod: text("tax_period").notNull(),
  taxableAmount: numeric("taxable_amount", { precision: 15, scale: 2 }).notNull(),
  gstAmount: numeric("gst_amount", { precision: 15, scale: 2 }).notNull(),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }),
  status: text("status").notNull().default("pending"),
  complianceScore: integer("compliance_score").notNull().default(50),
  dueDate: text("due_date"),
  filedDate: text("filed_date"),
  remarks: text("remarks"),
  aiDescription: text("ai_description"),
  isDeleted: boolean("is_deleted").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertComplianceSchema = createInsertSchema(complianceTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCompliance = z.infer<typeof insertComplianceSchema>;
export type Compliance = typeof complianceTable.$inferSelect;
