import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { siteSettingsTable } from "@workspace/db/schema";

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

export default router;
