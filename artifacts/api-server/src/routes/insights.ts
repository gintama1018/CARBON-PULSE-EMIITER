import { Router } from "express";
import { db } from "@workspace/db";
import { insightsTable, activitiesTable, usersTable, goalsTable } from "@workspace/db";
import { eq, and, desc, gte, lte, sql, asc } from "drizzle-orm";
import { randomUUID } from "crypto";
import { generateCarbonInsight } from "../services/gemini";

const router = Router();

function getWeekStart(date = new Date()): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().split("T")[0]!;
}

// GET /insights
router.get("/insights", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const insights = await db.query.insightsTable.findMany({
      where: eq(insightsTable.userId, userId),
      orderBy: [desc(insightsTable.createdAt)],
    });
    res.json(insights);
  } catch (err) {
    req.log.error({ err }, "listInsights error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /insights/latest
router.get("/insights/latest", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const weekStart = getWeekStart();
    let insight = await db.query.insightsTable.findFirst({
      where: and(
        eq(insightsTable.userId, userId),
        eq(insightsTable.weekStartDate, weekStart)
      ),
    });

    if (!insight) {
      // Return most recent insight
      insight = await db.query.insightsTable.findFirst({
        where: eq(insightsTable.userId, userId),
        orderBy: [desc(insightsTable.createdAt)],
      }) ?? undefined;
    }

    if (!insight) {
      res.status(404).json({ error: "No insights yet" });
      return;
    }
    res.json(insight);
  } catch (err) {
    req.log.error({ err }, "getLatestInsight error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /insights/generate
router.post("/insights/generate", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const weekStart = getWeekStart();
    const weekStartDate = new Date(weekStart);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 7);

    // Prev week
    const prevWeekStart = new Date(weekStartDate);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);

    // This week's activities
    const thisWeekActs = await db.query.activitiesTable.findMany({
      where: and(
        eq(activitiesTable.userId, userId),
        gte(activitiesTable.loggedAt, weekStartDate),
        lte(activitiesTable.loggedAt, weekEndDate)
      ),
    });

    const prevWeekActs = await db.query.activitiesTable.findMany({
      where: and(
        eq(activitiesTable.userId, userId),
        gte(activitiesTable.loggedAt, prevWeekStart),
        lte(activitiesTable.loggedAt, weekStartDate)
      ),
    });

    const thisTotal = thisWeekActs.reduce((s, a) => s + a.co2Grams, 0) / 1000;
    const prevTotal = prevWeekActs.reduce((s, a) => s + a.co2Grams, 0) / 1000;

    const breakdown: Record<string, number> = {};
    for (const act of thisWeekActs) {
      breakdown[act.category] = (breakdown[act.category] ?? 0) + act.co2Grams / 1000;
    }

    const topCategory = Object.entries(breakdown).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "TRANSPORT";
    const deltaPercent = prevTotal > 0 ? ((thisTotal - prevTotal) / prevTotal) * 100 : 0;
    const deltaDirection = deltaPercent > 2 ? "up" : deltaPercent < -2 ? "down" : "flat";

    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, userId) });
    const goalKg = user?.weeklyBudgetKg ?? 100;

    const geminiResult = await generateCarbonInsight({
      totalCo2Kg: thisTotal,
      deltaPercent,
      deltaDirection,
      breakdown,
      goalKg,
      topCategory,
    });

    // Upsert insight
    const insightId = randomUUID();
    const [insight] = await db
      .insert(insightsTable)
      .values({
        id: insightId,
        userId,
        weekStartDate: weekStart,
        insightText: geminiResult.insight_text,
        primaryDriver: geminiResult.primary_driver,
        suggestedAction: geminiResult.suggested_action,
        projectedSavingKgYear: geminiResult.projected_annual_saving_kg,
        totalCo2KgForWeek: thisTotal,
        deltaFromPrevWeek: deltaPercent,
        rawGeminiResponse: geminiResult as unknown as Record<string, unknown>,
      })
      .onConflictDoUpdate({
        target: [insightsTable.userId, insightsTable.weekStartDate],
        set: {
          insightText: geminiResult.insight_text,
          primaryDriver: geminiResult.primary_driver,
          suggestedAction: geminiResult.suggested_action,
          projectedSavingKgYear: geminiResult.projected_annual_saving_kg,
          totalCo2KgForWeek: thisTotal,
          deltaFromPrevWeek: deltaPercent,
          rawGeminiResponse: geminiResult as unknown as Record<string, unknown>,
        },
      })
      .returning();

    res.json(insight);
  } catch (err) {
    req.log.error({ err }, "generateInsight error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /insights/weekly-summary
router.get("/insights/weekly-summary", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const eightWeeksAgo = new Date();
    eightWeeksAgo.setDate(eightWeeksAgo.getDate() - 56);

    const activities = await db.query.activitiesTable.findMany({
      where: and(
        eq(activitiesTable.userId, userId),
        gte(activitiesTable.loggedAt, eightWeeksAgo)
      ),
      orderBy: [asc(activitiesTable.loggedAt)],
    });

    // Group by week
    const weekMap = new Map<string, { totalCo2Kg: number; byCategory: Record<string, number> }>();

    for (const act of activities) {
      const wk = getWeekStart(act.loggedAt);
      if (!weekMap.has(wk)) weekMap.set(wk, { totalCo2Kg: 0, byCategory: {} });
      const entry = weekMap.get(wk)!;
      entry.totalCo2Kg += act.co2Grams / 1000;
      entry.byCategory[act.category] = (entry.byCategory[act.category] ?? 0) + act.co2Grams / 1000;
    }

    const summaries = Array.from(weekMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([weekStartDate, data]) => ({
        weekStartDate,
        totalCo2Kg: Math.round(data.totalCo2Kg * 100) / 100,
        byCategory: Object.fromEntries(
          Object.entries(data.byCategory).map(([k, v]) => [k, Math.round(v * 100) / 100])
        ),
      }));

    res.json(summaries);
  } catch (err) {
    req.log.error({ err }, "weeklySummary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
