import { Router } from "express";
import { db } from "@workspace/db";
import { activitiesTable, emissionFactorsTable } from "@workspace/db";
import { eq, and, desc, gte, lte, count, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import { calculateCo2Grams, compareTransportModes } from "../services/carbonCalc";

const router = Router();

// GET /activities
router.get("/activities", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const page = parseInt(String(req.query["page"] ?? "1"), 10);
  const limit = parseInt(String(req.query["limit"] ?? "20"), 10);
  const category = req.query["category"] as string | undefined;
  const from = req.query["from"] as string | undefined;
  const to = req.query["to"] as string | undefined;

  try {
    const conditions = [eq(activitiesTable.userId, userId)];
    if (category) conditions.push(eq(activitiesTable.category, category));
    if (from) conditions.push(gte(activitiesTable.loggedAt, new Date(from)));
    if (to) conditions.push(lte(activitiesTable.loggedAt, new Date(to)));

    const where = and(...conditions);
    const offset = (page - 1) * limit;

    const [data, totalResult] = await Promise.all([
      db.query.activitiesTable.findMany({
        where,
        orderBy: [desc(activitiesTable.loggedAt)],
        limit,
        offset,
      }),
      db.select({ count: count() }).from(activitiesTable).where(where),
    ]);

    res.json({ data, total: totalResult[0]?.count ?? 0, page, limit });
  } catch (err) {
    req.log.error({ err }, "listActivities error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /activities
router.post("/activities", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { category, subcategory, quantity, unit, description, loggedAt, originLat, originLng, destLat, destLng } = req.body as {
    category: string;
    subcategory: string;
    quantity: number;
    unit: string;
    description?: string;
    loggedAt?: string;
    originLat?: number;
    originLng?: number;
    destLat?: number;
    destLng?: number;
  };

  if (!category || !subcategory || quantity == null || !unit) {
    res.status(400).json({ error: "category, subcategory, quantity, unit are required" });
    return;
  }

  try {
    const co2Grams = calculateCo2Grams(subcategory, quantity);

    const [activity] = await db.insert(activitiesTable).values({
      id: randomUUID(),
      userId,
      category,
      subcategory,
      quantity,
      unit,
      co2Grams,
      description: description ?? null,
      loggedAt: loggedAt ? new Date(loggedAt) : new Date(),
      originLat: originLat ?? null,
      originLng: originLng ?? null,
      destLat: destLat ?? null,
      destLng: destLng ?? null,
    }).returning();

    res.status(201).json(activity);
  } catch (err) {
    req.log.error({ err }, "createActivity error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /activities/transport-preview
router.post("/activities/transport-preview", async (req, res) => {
  const { subcategory, distanceKm } = req.body as {
    subcategory: string;
    distanceKm: number;
  };

  if (!subcategory || distanceKm == null) {
    res.status(400).json({ error: "subcategory and distanceKm are required" });
    return;
  }

  try {
    const co2Grams = calculateCo2Grams(subcategory, distanceKm);
    const allModes = compareTransportModes(distanceKm);
    res.json({ distanceKm, co2Grams: Math.round(co2Grams), allModes });
  } catch (err) {
    req.log.error({ err }, "previewTransport error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /activities/:id
router.get("/activities/:id", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const activity = await db.query.activitiesTable.findFirst({
      where: and(
        eq(activitiesTable.id, req.params["id"]!),
        eq(activitiesTable.userId, userId)
      ),
    });
    if (!activity) { res.status(404).json({ error: "Not found" }); return; }
    res.json(activity);
  } catch (err) {
    req.log.error({ err }, "getActivity error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /activities/:id
router.patch("/activities/:id", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { quantity, description, loggedAt } = req.body as {
    quantity?: number;
    description?: string;
    loggedAt?: string;
  };

  try {
    const updates: Partial<typeof activitiesTable.$inferInsert> = {};
    if (quantity !== undefined) updates.quantity = quantity;
    if (description !== undefined) updates.description = description;
    if (loggedAt !== undefined) updates.loggedAt = new Date(loggedAt);

    const [updated] = await db.update(activitiesTable)
      .set(updates)
      .where(and(
        eq(activitiesTable.id, req.params["id"]!),
        eq(activitiesTable.userId, userId)
      ))
      .returning();

    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "updateActivity error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /activities/:id
router.delete("/activities/:id", async (req, res) => {
  const userId = req.headers["x-user-id"] as string | undefined;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const result = await db.delete(activitiesTable)
      .where(and(
        eq(activitiesTable.id, req.params["id"]!),
        eq(activitiesTable.userId, userId)
      ))
      .returning({ id: activitiesTable.id });

    if (result.length === 0) { res.status(404).json({ error: "Not found" }); return; }
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "deleteActivity error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
