import { Router } from "express";
import { db } from "@workspace/db";
import { activitiesTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, ne, asc } from "drizzle-orm";

const router = Router();

function getWeekStart(date = new Date()): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET /community/benchmark
router.get("/community/benchmark", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, userId) });
    const region = user?.region ?? "IN";

    const weekStart = getWeekStart();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    // User's this-week total
    const userActs = await db.query.activitiesTable.findMany({
      where: and(
        eq(activitiesTable.userId, userId),
        gte(activitiesTable.loggedAt, weekStart),
        lte(activitiesTable.loggedAt, weekEnd)
      ),
    });
    const userWeeklyKg = userActs.reduce((s, a) => s + a.co2Grams / 1000, 0);

    // All users this week
    const allUsers = await db.query.usersTable.findMany();
    const weeklyTotals: number[] = [];

    for (const u of allUsers) {
      const acts = await db.query.activitiesTable.findMany({
        where: and(
          eq(activitiesTable.userId, u.id),
          gte(activitiesTable.loggedAt, weekStart),
          lte(activitiesTable.loggedAt, weekEnd)
        ),
      });
      if (acts.length > 0) {
        weeklyTotals.push(acts.reduce((s, a) => s + a.co2Grams / 1000, 0));
      }
    }

    weeklyTotals.sort((a, b) => a - b);
    const totalUsers = weeklyTotals.length;
    const usersBelow = weeklyTotals.filter((v) => v > userWeeklyKg).length;
    const percentile = totalUsers > 0 ? Math.round((usersBelow / totalUsers) * 100) : 50;
    const regionAvgKg = totalUsers > 0 ? weeklyTotals.reduce((s, v) => s + v, 0) / totalUsers : 50;

    let badge: string | null = null;
    if (percentile >= 90) badge = "Top 10% Carbon Saver";
    else if (percentile >= 75) badge = "Top 25% Carbon Saver";
    else if (percentile >= 50) badge = "Above Average";

    res.json({
      percentile,
      userWeeklyKg: Math.round(userWeeklyKg * 100) / 100,
      regionAvgKg: Math.round(regionAvgKg * 100) / 100,
      region,
      totalUsers: Math.max(totalUsers, 1),
      badge,
    });
  } catch (err) {
    req.log.error({ err }, "benchmark error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /community/trends
router.get("/community/trends", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities = await db.query.activitiesTable.findMany({
      where: gte(activitiesTable.loggedAt, thirtyDaysAgo),
      orderBy: [asc(activitiesTable.loggedAt)],
    });

    // Group by date and average across users
    const dayUserMap = new Map<string, Map<string, number>>();

    for (const act of activities) {
      const dateKey = act.loggedAt.toISOString().split("T")[0]!;
      if (!dayUserMap.has(dateKey)) dayUserMap.set(dateKey, new Map());
      const userMap = dayUserMap.get(dateKey)!;
      userMap.set(act.userId, (userMap.get(act.userId) ?? 0) + act.co2Grams / 1000);
    }

    const trends = Array.from(dayUserMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, userMap]) => {
        const vals = Array.from(userMap.values());
        const avgCo2Kg = vals.reduce((s, v) => s + v, 0) / vals.length;
        return { date, avgCo2Kg: Math.round(avgCo2Kg * 100) / 100 };
      });

    res.json(trends);
  } catch (err) {
    req.log.error({ err }, "communityTrends error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
