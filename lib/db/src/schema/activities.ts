import { pgTable, text, real, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const activitiesTable = pgTable(
  "activities",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    category: text("category").notNull(), // TRANSPORT | FOOD | ENERGY | SHOPPING | WASTE
    subcategory: text("subcategory").notNull(),
    quantity: real("quantity").notNull(),
    unit: text("unit").notNull(),
    co2Grams: real("co2_grams").notNull(),
    description: text("description"),
    loggedAt: timestamp("logged_at").defaultNow().notNull(),
    originLat: real("origin_lat"),
    originLng: real("origin_lng"),
    destLat: real("dest_lat"),
    destLng: real("dest_lng"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("activities_user_logged_idx").on(t.userId, t.loggedAt),
    index("activities_user_category_idx").on(t.userId, t.category, t.loggedAt),
  ]
);

export const insertActivitySchema = createInsertSchema(activitiesTable).omit({ createdAt: true });
export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activitiesTable.$inferSelect;
