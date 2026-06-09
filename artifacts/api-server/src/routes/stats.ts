import { Router } from "express";
import { db } from "@workspace/db";
import { activitiesTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, desc, asc } from "drizzle-orm";

const router = Router();

function getWeekStart(date = new Date()): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// GET /stats/daily
router.get("/stats/daily", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const days = parseInt(String(req.query["days"] ?? "30"), 10);

  try {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const activities = await db.query.activitiesTable.findMany({
      where: and(eq(activitiesTable.userId, userId), gte(activitiesTable.loggedAt, since)),
      orderBy: [asc(activitiesTable.loggedAt)],
    });

    const dayMap = new Map<string, { totalCo2Kg: number; byCategory: Record<string, number> }>();

    for (const act of activities) {
      const dateKey = act.loggedAt.toISOString().split("T")[0]!;
      if (!dayMap.has(dateKey)) dayMap.set(dateKey, { totalCo2Kg: 0, byCategory: {} });
      const entry = dayMap.get(dateKey)!;
      entry.totalCo2Kg += act.co2Grams / 1000;
      entry.byCategory[act.category] = (entry.byCategory[act.category] ?? 0) + act.co2Grams / 1000;
    }

    const result = Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({
        date,
        totalCo2Kg: Math.round(data.totalCo2Kg * 100) / 100,
        byCategory: Object.fromEntries(Object.entries(data.byCategory).map(([k, v]) => [k, Math.round(v * 100) / 100])),
      }));

    res.json(result);
  } catch (err) {
    req.log.error({ err }, "dailyStats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /stats/category-breakdown
router.get("/stats/category-breakdown", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const from = req.query["from"] as string | undefined;
  const to = req.query["to"] as string | undefined;

  try {
    const conditions = [eq(activitiesTable.userId, userId)];
    if (from) conditions.push(gte(activitiesTable.loggedAt, new Date(from)));
    if (to) conditions.push(lte(activitiesTable.loggedAt, new Date(to)));

    const activities = await db.query.activitiesTable.findMany({
      where: and(...conditions),
    });

    const catMap = new Map<string, { totalCo2Kg: number; count: number }>();
    let grandTotal = 0;

    for (const act of activities) {
      if (!catMap.has(act.category)) catMap.set(act.category, { totalCo2Kg: 0, count: 0 });
      const entry = catMap.get(act.category)!;
      entry.totalCo2Kg += act.co2Grams / 1000;
      entry.count += 1;
      grandTotal += act.co2Grams / 1000;
    }

    const breakdown = Array.from(catMap.entries()).map(([category, data]) => ({
      category,
      totalCo2Kg: Math.round(data.totalCo2Kg * 100) / 100,
      percentage: grandTotal > 0 ? Math.round((data.totalCo2Kg / grandTotal) * 1000) / 10 : 0,
      count: data.count,
    }));

    res.json(breakdown);
  } catch (err) {
    req.log.error({ err }, "categoryBreakdown error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /stats/streak
router.get("/stats/streak", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, userId) });
    const budgetKg = user?.weeklyBudgetKg ?? 100;
    const dailyBudgetKg = budgetKg / 7;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const activities = await db.query.activitiesTable.findMany({
      where: and(eq(activitiesTable.userId, userId), gte(activitiesTable.loggedAt, thirtyDaysAgo)),
      orderBy: [asc(activitiesTable.loggedAt)],
    });

    // Group by day
    const dayTotals = new Map<string, number>();
    for (const act of activities) {
      const d = act.loggedAt.toISOString().split("T")[0]!;
      dayTotals.set(d, (dayTotals.get(d) ?? 0) + act.co2Grams / 1000);
    }

    // Calculate streak (consecutive days under daily budget, going back from today)
    let currentStreak = 0;
    let longestStreak = 0;
    let streak = 0;

    const today = new Date().toISOString().split("T")[0]!;
    const todayKg = dayTotals.get(today) ?? 0;
    const todayUnderBudget = todayKg <= dailyBudgetKg;

    // Go through last 30 days
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0]!;
      const dayKg = dayTotals.get(key) ?? 0;

      if (dayKg <= dailyBudgetKg && dayTotals.has(key)) {
        streak++;
        if (i === 0 || (currentStreak === 0 && streak > 0)) currentStreak = streak;
        longestStreak = Math.max(longestStreak, streak);
      } else {
        if (i === 0) currentStreak = 0;
        streak = 0;
      }
    }

    // Compute this week total
    const weekStart = getWeekStart();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weekActivities = await db.query.activitiesTable.findMany({
      where: and(
        eq(activitiesTable.userId, userId),
        gte(activitiesTable.loggedAt, weekStart),
        lte(activitiesTable.loggedAt, weekEnd)
      ),
    });

    const thisWeekCo2Kg = weekActivities.reduce((s, a) => s + a.co2Grams / 1000, 0);

    // Badges
    const badges: string[] = [];
    if (currentStreak >= 3) badges.push("3-Day Green Streak");
    if (currentStreak >= 7) badges.push("7-Day Champion");
    if (longestStreak >= 30) badges.push("Month-Long Warrior");

    res.json({
      currentStreak,
      longestStreak,
      todayUnderBudget,
      weeklyBudgetKg: budgetKg,
      thisWeekCo2Kg: Math.round(thisWeekCo2Kg * 100) / 100,
      badges,
    });
  } catch (err) {
    req.log.error({ err }, "streak error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /stats/dashboard
router.get("/stats/dashboard", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, userId) });
    const weeklyBudgetKg = user?.weeklyBudgetKg ?? 100;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const weekStart = getWeekStart();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const prevWeekStart = new Date(weekStart);
    prevWeekStart.setDate(prevWeekStart.getDate() - 7);

    const [todayActs, thisWeekActs, prevWeekActs, recentActs] = await Promise.all([
      db.query.activitiesTable.findMany({
        where: and(eq(activitiesTable.userId, userId), gte(activitiesTable.loggedAt, today), lte(activitiesTable.loggedAt, tomorrow)),
      }),
      db.query.activitiesTable.findMany({
        where: and(eq(activitiesTable.userId, userId), gte(activitiesTable.loggedAt, weekStart), lte(activitiesTable.loggedAt, weekEnd)),
      }),
      db.query.activitiesTable.findMany({
        where: and(eq(activitiesTable.userId, userId), gte(activitiesTable.loggedAt, prevWeekStart), lte(activitiesTable.loggedAt, weekStart)),
      }),
      db.query.activitiesTable.findMany({
        where: eq(activitiesTable.userId, userId),
        orderBy: [desc(activitiesTable.loggedAt)],
        limit: 5,
      }),
    ]);

    const todayCo2Kg = todayActs.reduce((s, a) => s + a.co2Grams / 1000, 0);
    const thisWeekCo2Kg = thisWeekActs.reduce((s, a) => s + a.co2Grams / 1000, 0);
    const prevWeekCo2Kg = prevWeekActs.reduce((s, a) => s + a.co2Grams / 1000, 0);

    const catMap = new Map<string, number>();
    for (const act of thisWeekActs) {
      catMap.set(act.category, (catMap.get(act.category) ?? 0) + act.co2Grams / 1000);
    }
    const topCategory = [...catMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

    const grandTotal = thisWeekCo2Kg;
    const categoryBreakdown = Array.from(catMap.entries()).map(([category, totalCo2Kg]) => ({
      category,
      totalCo2Kg: Math.round(totalCo2Kg * 100) / 100,
      percentage: grandTotal > 0 ? Math.round((totalCo2Kg / grandTotal) * 1000) / 10 : 0,
      count: thisWeekActs.filter((a) => a.category === category).length,
    }));

    const trendVsLastWeek = prevWeekCo2Kg > 0
      ? Math.round(((thisWeekCo2Kg - prevWeekCo2Kg) / prevWeekCo2Kg) * 1000) / 10
      : 0;

    // Quick streak (just check today)
    const dailyBudget = weeklyBudgetKg / 7;
    const todayUnder = todayCo2Kg <= dailyBudget;

    res.json({
      todayCo2Kg: Math.round(todayCo2Kg * 100) / 100,
      thisWeekCo2Kg: Math.round(thisWeekCo2Kg * 100) / 100,
      weeklyBudgetKg,
      budgetProgress: weeklyBudgetKg > 0 ? Math.min(100, Math.round((thisWeekCo2Kg / weeklyBudgetKg) * 1000) / 10) : 0,
      streak: todayUnder ? 1 : 0,
      topCategory,
      recentActivities: recentActs,
      categoryBreakdown,
      trendVsLastWeek,
    });
  } catch (err) {
    req.log.error({ err }, "dashboard error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
