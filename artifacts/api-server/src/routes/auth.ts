import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const router = Router();

// POST /auth/verify-token — upsert user from firebase token payload
router.post("/auth/verify-token", async (req, res) => {
  const { firebaseToken, displayName, email, avatarUrl } = req.body as {
    firebaseToken?: string;
    displayName?: string;
    email?: string;
    avatarUrl?: string;
  };

  if (!email) {
    res.status(400).json({ error: "email is required" });
    return;
  }

  try {
    // Check if user exists
    const existing = await db.query.usersTable.findFirst({
      where: eq(usersTable.email, email),
    });

    if (existing) {
      res.json(existing);
      return;
    }

    // Create new user
    const newUser = {
      id: randomUUID(),
      firebaseUid: firebaseToken ?? randomUUID(),
      email,
      displayName: displayName ?? null,
      avatarUrl: avatarUrl ?? null,
      region: "IN",
      weeklyBudgetKg: 100.0,
    };

    const [created] = await db.insert(usersTable).values(newUser).returning();
    res.json(created);
  } catch (err) {
    req.log.error({ err }, "verify-token error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
