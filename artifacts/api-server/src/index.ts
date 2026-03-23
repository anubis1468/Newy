import app from "./app";
import { logger } from "./lib/logger";
import { runDueTasks } from "./routes/tasks";
import { db } from "@workspace/db";
import { pageVersionsTable } from "@workspace/db/schema";
import { eq, lte, and } from "drizzle-orm";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  setInterval(() => {
    runDueTasks().catch((err) => logger.error({ err }, "Task scheduler error"));
  }, 60 * 1000);

  setInterval(async () => {
    try {
      const now = new Date();
      const due = await db
        .select()
        .from(pageVersionsTable)
        .where(and(eq(pageVersionsTable.status, "scheduled"), lte(pageVersionsTable.publishAt!, now)));
      for (const v of due) {
        await db
          .update(pageVersionsTable)
          .set({ status: "archived" })
          .where(and(eq(pageVersionsTable.pageId, v.pageId), eq(pageVersionsTable.status, "published")));
        await db
          .update(pageVersionsTable)
          .set({ status: "published", publishAt: null })
          .where(eq(pageVersionsTable.id, v.id));
        logger.info({ versionId: v.id, pageId: v.pageId }, "Auto-published scheduled version");
      }
    } catch (err) {
      logger.error({ err }, "Scheduled publish worker error");
    }
  }, 60 * 1000);
});
