import { Router } from "express";
import { db } from "@workspace/db";
import { goalsTable, activitiesTable } from "@workspace/db";
import { eq, and, gte, lte } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

function getThisWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const start = new Date(now);
  start.setDate(diff);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start, end };
}

// GET /goals
router.get("/goals", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const goals = await db.query.goalsTable.findMany({
      where: eq(goalsTable.userId, userId),
    });

    // Compute progress for active goals
    const { start, end } = getThisWeekRange();
    const activities = await db.query.activitiesTable.findMany({
      where: and(
        eq(activitiesTable.userId, userId),
        gte(activitiesTable.loggedAt, start),
        lte(activitiesTable.loggedAt, end)
      ),
    });

    const totalThisWeekKg = activities.reduce((s, a) => s + a.co2Grams, 0) / 1000;

    const goalsWithProgress = goals.map((g) => ({
      ...g,
      progress: g.isActive ? Math.min(100, (totalThisWeekKg / g.targetKgPerWeek) * 100) : null,
    }));

    res.json(goalsWithProgress);
  } catch (err) {
    req.log.error({ err }, "listGoals error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /goals
router.post("/goals", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { targetKgPerWeek, category, startDate, endDate } = req.body as {
    targetKgPerWeek: number;
    category?: string;
    startDate: string;
    endDate?: string;
  };

  if (!targetKgPerWeek || !startDate) {
    res.status(400).json({ error: "targetKgPerWeek and startDate are required" });
    return;
  }

  try {
    const [goal] = await db.insert(goalsTable).values({
      id: randomUUID(),
      userId,
      targetKgPerWeek,
      category: category ?? null,
      startDate,
      endDate: endDate ?? null,
      isActive: true,
    }).returning();

    res.status(201).json({ ...goal, progress: null });
  } catch (err) {
    req.log.error({ err }, "createGoal error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /goals/:id
router.patch("/goals/:id", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { targetKgPerWeek, isActive, endDate } = req.body as {
    targetKgPerWeek?: number;
    isActive?: boolean;
    endDate?: string;
  };

  try {
    const updates: Partial<typeof goalsTable.$inferInsert> = {};
    if (targetKgPerWeek !== undefined) updates.targetKgPerWeek = targetKgPerWeek;
    if (isActive !== undefined) updates.isActive = isActive;
    if (endDate !== undefined) updates.endDate = endDate;

    const [updated] = await db.update(goalsTable)
      .set(updates)
      .where(and(eq(goalsTable.id, req.params["id"]!), eq(goalsTable.userId, userId)))
      .returning();

    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ ...updated, progress: null });
  } catch (err) {
    req.log.error({ err }, "updateGoal error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /goals/:id
router.delete("/goals/:id", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const result = await db.delete(goalsTable)
      .where(and(eq(goalsTable.id, req.params["id"]!), eq(goalsTable.userId, userId)))
      .returning({ id: goalsTable.id });
    if (result.length === 0) { res.status(404).json({ error: "Not found" }); return; }
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteGoal error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
