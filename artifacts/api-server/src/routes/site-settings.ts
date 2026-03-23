import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { siteSettingsTable, announcementsTable } from "@workspace/db/schema";
import { eq, and, or, lte, isNull, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/site-settings", async (_req, res): Promise<void> => {
  try {
    const settings = await db.select().from(siteSettingsTable);
    const result: Record<string, string> = {};
    for (const s of settings) {
      result[s.key] = s.value;
    }
    res.json(result);
  } catch {
    res.json({});
  }
});

router.get("/announcements/active", async (_req, res): Promise<void> => {
  try {
    const now = new Date();
    const active = await db
      .select()
      .from(announcementsTable)
      .where(
        and(
          eq(announcementsTable.isActive, true),
          or(isNull(announcementsTable.startAt), lte(announcementsTable.startAt, now)),
          or(isNull(announcementsTable.endAt), sql`${announcementsTable.endAt} > NOW()`)
        )
      )
      .orderBy(announcementsTable.createdAt);
    res.json(active);
  } catch {
    res.json([]);
  }
});

export default router;
