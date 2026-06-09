import { pgTable, text, real, timestamp, json, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const insightsTable = pgTable(
  "insights",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    weekStartDate: text("week_start_date").notNull(), // YYYY-MM-DD
    insightText: text("insight_text").notNull(),
    primaryDriver: text("primary_driver").notNull(),
    suggestedAction: text("suggested_action").notNull(),
    projectedSavingKgYear: real("projected_saving_kg_year").notNull().default(0),
    totalCo2KgForWeek: real("total_co2_kg_for_week").notNull().default(0),
    deltaFromPrevWeek: real("delta_from_prev_week").notNull().default(0),
    rawGeminiResponse: json("raw_gemini_response"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    unique("insights_user_week_unique").on(t.userId, t.weekStartDate),
  ]
);

export const insertInsightSchema = createInsertSchema(insightsTable).omit({ createdAt: true });
export type InsertInsight = z.infer<typeof insertInsightSchema>;
export type Insight = typeof insightsTable.$inferSelect;
