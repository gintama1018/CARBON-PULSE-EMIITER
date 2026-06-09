import { pgTable, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const emissionFactorsTable = pgTable("emission_factors", {
  id: text("id").primaryKey(),
  category: text("category").notNull(),
  subcategory: text("subcategory").notNull().unique(),
  factorGPerUnit: real("factor_g_per_unit").notNull(),
  unit: text("unit").notNull(),
  label: text("label").notNull(),
  description: text("description"),
  region: text("region").notNull().default("IN"),
  source: text("source").notNull().default("IPCC AR6 2023"),
  validFrom: timestamp("valid_from").defaultNow().notNull(),
});

export const insertEmissionFactorSchema = createInsertSchema(emissionFactorsTable);
export type InsertEmissionFactor = z.infer<typeof insertEmissionFactorSchema>;
export type EmissionFactor = typeof emissionFactorsTable.$inferSelect;
